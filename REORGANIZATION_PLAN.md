# Project Reorganization Plan

## Current Issues Identified:

1. **Frontend files at root level:** `index.html`, `script.js`, `style.css` should be in `public/` folder
2. **Database file misplaced:** `scripts/database.sqlite` should be in `data/` folder
3. **public/ folder is empty** while frontend files are at root

## Proposed Structure:

```
2026-2-24/
├── server.js                 # Main Express server
├── package.json              # Dependencies
├── .env                      # Environment variables (create if needed)
├── data/                     # NEW: Database files
│   └── database.sqlite      # Moved from scripts/
├── public/                   # NEW: Static frontend files
│   ├── index.html
│   ├── script.js
│   └── style.css
├── src/
│   ├── config/
│   │   └── db.js
│   ├── middleware/
│   │   ├── auth.js
│   │   ├── checkAdmin.js
│   │   ├── checkRole.js
│   │   ├── checkVerifiedDoctor.js
│   │   └── validation.js
│   ├── models/
│   │   ├── Application.js
│   │   ├── Appointment.js
│   │   ├── DoctorRating.js
│   │   ├── FamilyMember.js
│   │   ├── Message.js
│   │   ├── Notification.js
│   │   ├── Pharmacy.js
│   │   ├── PharmacySuggestion.js
│   │   ├── Prescription.js
│   │   ├── Specialization.js
│   │   └── User.js
│   ├── routes/
│   │   ├── admin.js
│   │   ├── auth.js
│   │   ├── clinical.js
│   │   ├── family.js
│   │   ├── messages.js
│   │   ├── notifications.js
│   │   ├── pharmacy.js
│   │   └── users.js
│   └── utils/
│       └── encryption.js
├── uploads/                  # User uploaded files (preserved)
│   ├── doctors/
│   ├── prescriptions/
│   └── (other uploaded files)
├── docs/                     # Documentation
├── logs/                     # Application logs
├── scripts/                  # Utility/Diagnostic scripts
└── tests/                    # Test files
```

## Changes to Make:

1. Move `index.html`, `script.js`, `style.css` → `public/`
2. Create `data/` folder and move `scripts/database.sqlite` → `data/`
3. Update `server.js` to serve static files from `public/` instead of root

## Files Already Well Organized:
- ✅ src/config/ - Database configuration
- ✅ src/middleware/ - Authentication & authorization middleware
- ✅ src/models/ - Sequelize models (all 12 models)
- ✅ src/routes/ - API routes (8 route files)
- ✅ src/utils/ - Utility functions
- ✅ uploads/ - Properly structured with subdirectories
- ✅ docs/ - Documentation files
- ✅ logs/ - Log files
- ✅ tests/ - Test files
- ✅ scripts/ - Diagnostic/utility scripts

