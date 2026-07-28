import os
import json
from typing import TypedDict, Optional
from dotenv import load_dotenv
from pydantic import BaseModel, Field
from langchain_groq import ChatGroq
from langgraph.graph import StateGraph, END

# Load environment variables from .env file FIRST
load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise ValueError(
        "GROQ_API_KEY not found in environment variables. "
        "Please check your .env file inside the backend directory."
    )


# Structured Schema for Form + Risk Assessment
class ComplaintStateSchema(BaseModel):
    customer_name: Optional[str] = Field(
        None, description="Name of the customer or pharmacy, e.g., Apollo Pharmacy"
    )
    product_name: Optional[str] = Field(
        None,
        description="Product or API name, e.g., Amoxicillin Capsules, Metformin Hydrochloride",
    )
    product_strength: Optional[str] = Field(
        None, description="Product strength/grade, e.g., 500 mg, IP/BP"
    )
    batch_number: Optional[str] = Field(
        None, description="Batch or Lot number, e.g., BMX24602, MFH260712A"
    )
    mfg_date: Optional[str] = Field(
        None, description="Manufacturing date YYYY-MM or YYYY-MM-DD"
    )
    expiry_date: Optional[str] = Field(
        None, description="Expiry date YYYY-MM or YYYY-MM-DD"
    )
    affected_quantity: Optional[str] = Field(
        None,
        description="Quantity affected, e.g., 48 capsules, 50 kg 2 HDP drums",
    )
    complaint_description: Optional[str] = Field(
        None, description="Detailed nature of defect or issue"
    )

    # Risk Assessment
    severity: Optional[str] = Field(
        None, description="Criticality level: Low, Moderate, Major, or Critical"
    )
    suggested_action: Optional[str] = Field(
        None,
        description="Recommended next steps, e.g., Route to QA investigation and issue replacement",
    )
    risk_summary: Optional[str] = Field(
        None,
        description="Summary of quality/compliance risk based on pharma QMS standards",
    )


class AgentState(TypedDict):
    input_prompt: str
    existing_data: dict
    extracted_data: dict
    ai_response: str


# Initialize LLM using Groq
llm = ChatGroq(
    groq_api_key=GROQ_API_KEY,
    model_name="llama-3.3-70b-versatile",  # Using llama-3.3-70b-versatile for robust structured output parsing
    temperature=0.1,
)

structured_llm = llm.with_structured_output(ComplaintStateSchema)

SYSTEM_PROMPT = """You are an AI Co-Pilot for a Pharmaceutical Quality Management System (QMS).
Your goal is to parse user prompts or document text to extract customer complaint data and provide a QMS Risk Assessment.

Guidelines:
1. Merge new information with any existing form state provided. Do not overwrite non-null existing fields unless the user specifically asks to update/change them.
2. Based on the complaint details, evaluate the QMS risk and severity (Critical, Major, Minor), suggested CAPA/QA actions, and a concise risk reasoning summary.
"""


def process_complaint_node(state: AgentState):
    prompt = f"""
Existing Form State:
{json.dumps(state['existing_data'], indent=2)}

User Input / Document Content:
"{state['input_prompt']}"

Extract/Update all fields according to the instructions.
"""
    result = structured_llm.invoke(
        [("system", SYSTEM_PROMPT), ("human", prompt)]
    )

    # Merge existing and newly extracted non-null fields
    merged = state["existing_data"].copy()
    for field, val in result.model_dump().items():
        if val is not None:
            merged[field] = val

    state["extracted_data"] = merged
    
    batch = merged.get("batch_number")
    batch_str = f" for batch {batch}" if batch else ""
    state["ai_response"] = (
        f"Updated complaint details{batch_str} successfully. "
        "Form fields and QMS risk assessment have been populated."
    )
    return state


# LangGraph Construction
workflow = StateGraph(AgentState)
workflow.add_node("process_complaint", process_complaint_node)
workflow.set_entry_point("process_complaint")
workflow.add_edge("process_complaint", END)

complaint_agent = workflow.compile()