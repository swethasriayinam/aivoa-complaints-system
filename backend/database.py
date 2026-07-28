import datetime
from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker

# Uses SQLite file database 'aivoa_complaints.db' out of the box
DATABASE_URL = "sqlite:///./aivoa_complaints.db"

# If using PostgreSQL instead, uncomment below:
# DATABASE_URL = "postgresql://postgres:postgres@localhost:5432/aivoa_complaints"

engine = create_engine(
    DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class ComplaintModel(Base):
    __tablename__ = "complaints"

    id = Column(Integer, primary_key=True, index=True)
    customer_name = Column(String(255), nullable=True)
    product_name = Column(String(255), nullable=True)
    product_strength = Column(String(100), nullable=True)
    batch_number = Column(String(100), nullable=True)
    mfg_date = Column(String(50), nullable=True)
    expiry_date = Column(String(50), nullable=True)
    affected_quantity = Column(String(100), nullable=True)
    complaint_description = Column(Text, nullable=True)
    
    # AI Risk Assessment fields
    severity = Column(String(50), nullable=True)  # Low, Moderate, Major, Critical
    suggested_action = Column(Text, nullable=True)
    risk_summary = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

def init_db():
    Base.metadata.create_all(bind=engine)

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully!")