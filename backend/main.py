import os
import io
import json
import datetime
from typing import Optional, List

from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, Form, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from pypdf import PdfReader

from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, Session

from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage, SystemMessage
from langgraph.graph import StateGraph, START, END
from typing_extensions import TypedDict

# Load environment variables from .env file
load_dotenv()

# --- Database Setup ---
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./qms_complaints.db")

engine = create_engine(
    DATABASE_URL, 
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class DBComplaint(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    complaint_source = Column(String(100))
    customer_name = Column(String(200))
    product_name = Column(String(200))
    product_strength = Column(String(100))
    batch_number = Column(String(100))
    affected_quantity = Column(String(100))
    mfg_date = Column(String(100))
    expiry_date = Column(String(100))
    originating_site_block = Column(String(100))
    impacted_npm = Column(String(200))
    complaint_category = Column(String(200))
    complaint_description = Column(Text)
    severity = Column(String(50))
    suggested_next_action = Column(Text)
    initial_risk_assessment = Column(Text)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

# --- Pydantic Schemas ---
class ComplaintFormState(BaseModel):
    complaintSource: Optional[str] = Field(default="")
    customerName: Optional[str] = Field(default="")
    productName: Optional[str] = Field(default="")
    productStrength: Optional[str] = Field(default="")
    batchNumber: Optional[str] = Field(default="")
    affectedQuantity: Optional[str] = Field(default="")
    mfgDate: Optional[str] = Field(default="")
    expiryDate: Optional[str] = Field(default="")
    originatingSiteBlock: Optional[str] = Field(default="Manufacturing")
    impactedNonProductMaterials: Optional[str] = Field(default="")
    complaintCategory: Optional[str] = Field(default="")
    complaintDescription: Optional[str] = Field(default="")
    severity: Optional[str] = Field(default="")
    suggestedNextAction: Optional[str] = Field(default="")
    initialRiskAssessment: Optional[str] = Field(default="")

class ExtractAndAssessOutput(BaseModel):
    updatedForm: ComplaintFormState
    copilotResponse: str = Field(description="Summary for chat interface")

class AgentState(TypedDict):
    messages: List[HumanMessage]
    current_form: dict
    output: Optional[ExtractAndAssessOutput]

# --- Groq & LangGraph Orchestration ---
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY or GROQ_API_KEY == "YOUR_GROQ_API_KEY":
    raise ValueError(
        "GROQ_API_KEY environment variable is not set. "
        "Please create a .env file or set $env:GROQ_API_KEY in your terminal."
    )

llm = ChatGroq(
    model_name=GROQ_MODEL, 
    temperature=0.1, 
    api_key=GROQ_API_KEY
)

def agent_node(state: AgentState):
    structured_llm = llm.with_structured_output(ExtractAndAssessOutput)
    
    system_prompt = f"""You are the AIVOA Copilot for Quality Assurance and Customer Complaint Logging.
Analyze the input, extract pharmaceutical complaint data, assess the risk level, and return the structured form.

Current Form:
{json.dumps(state.get('current_form', {}), indent=2)}

Rules:
1. Maintain unedited fields unless explicitly changed by the prompt/document.
2. Infer severity (Minor, Major, Critical), risk assessment, and recommended next action.
"""
    messages = [SystemMessage(content=system_prompt)] + state["messages"]
    result = structured_llm.invoke(messages)
    return {"output": result}

workflow = StateGraph(AgentState)
workflow.add_node("agent", agent_node)
workflow.add_edge(START, "agent")
workflow.add_edge("agent", END)
graph_app = workflow.compile()

# --- FastAPI Setup & Endpoints ---
app = FastAPI(title="AIVOA QMS Complaint Service")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str
    currentForm: dict

@app.post("/api/chat")
async def chat_endpoint(req: ChatRequest):
    try:
        res = graph_app.invoke({
            "messages": [HumanMessage(content=req.message)],
            "current_form": req.currentForm
        })
        output: ExtractAndAssessOutput = res["output"]
        return {"form": output.updatedForm.dict(), "response": output.copilotResponse}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/upload")
async def upload_document(file: UploadFile = File(...), currentForm: str = Form("{}")):
    try:
        content = await file.read()
        extracted_text = ""
        if file.filename.endswith(".pdf"):
            pdf_reader = PdfReader(io.BytesIO(content))
            for page in pdf_reader.pages:
                extracted_text += page.extract_text() or ""
        else:
            extracted_text = content.decode("utf-8", errors="ignore")

        res = graph_app.invoke({
            "messages": [HumanMessage(content=f"Document ({file.filename}):\n{extracted_text}")],
            "current_form": json.loads(currentForm)
        })
        output: ExtractAndAssessOutput = res["output"]
        return {"form": output.updatedForm.dict(), "response": f"Parsed {file.filename} successfully."}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/commit")
async def commit_complaint(form: ComplaintFormState, db: Session = Depends(get_db)):
    db_item = DBComplaint(
        complaint_source=form.complaintSource,
        customer_name=form.customerName,
        product_name=form.productName,
        product_strength=form.productStrength,
        batch_number=form.batchNumber,
        affected_quantity=form.affectedQuantity,
        mfg_date=form.mfgDate,
        expiry_date=form.expiryDate,
        originating_site_block=form.originatingSiteBlock,
        impacted_npm=form.impactedNonProductMaterials,
        complaint_category=form.complaintCategory,
        complaint_description=form.complaintDescription,
        severity=form.severity,
        suggested_next_action=form.suggestedNextAction,
        initial_risk_assessment=form.initialRiskAssessment
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    return {"status": "success", "id": db_item.id}