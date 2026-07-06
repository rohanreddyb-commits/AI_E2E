from pydantic import BaseModel, Field
from typing import Optional, Literal
from enum import Enum

class Credentials(BaseModel):
    username: str
    password: str

class AuthConfig(BaseModel):
    mode: Literal["manual", "jwt", "sso"]
    login_url: Optional[str] = None
    credentials: Optional[Credentials] = None
    jwt: Optional[str] = None
    storageStatePath: Optional[str] = None

class RunConfig(BaseModel):
    url: str
    auth: AuthConfig
    scope: Literal["full", "targeted", "ui_ux", "content", "flow"]
    targetFeature: Optional[str] = None
    slowMo: int = Field(default=0, ge=0, le=2000)

class RunStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"
    STOPPED = "stopped"
