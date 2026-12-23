from getpass import getpass

from app import models
from app.database import SessionLocal
from app.security import pwd_context

db = SessionLocal()
phone = input("Phone number: ").strip()
user = db.query(models.User).filter_by(phone=phone).first()
if user is None:
    print("No account with this phone number.")
else:
    password = getpass("New password (at least 8 characters): ")
    if len(password) < 8 or password != getpass("Type it again: "):
        print("Too short or not matching. Nothing changed.")
    else:
        user.password_hash = pwd_context.hash(password)
        db.commit()
        print("Password changed.")
db.close()