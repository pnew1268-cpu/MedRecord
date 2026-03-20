# Medical System - Project Structure

## 📁 Organized Directory Structure

```
medical-system/
├── 📄 Core Files
│   ├── server.js              # Main server entry point
│   ├── package.json           # Dependencies and scripts
│   ├── .env                  # Environment variables
│   ├── index.html            # Frontend entry
│   ├── script.js             # Frontend logic
│   └── style.css             # Frontend styling
│
├── 📁 src/                     # Source code (organized)
│   ├── config/              # Configuration files
│   │   └── db.js          # Database connection
│   ├── controllers/         # Route handlers (future)
│   ├── middleware/          # Express middleware
│   │   ├── auth.js
│   │   ├── checkAdmin.js
│   │   ├── checkRole.js
│   │   ├── checkVerifiedDoctor.js
│   │   └── validation.js
│   ├── models/              # Database models
│   │   ├── User.js
│   │   ├── Appointment.js
│   │   ├── Prescription.js
│   │   ├── Notification.js
│   │   ├── Message.js
│   │   ├── FamilyMember.js
│   │   ├── DoctorRating.js
│   │   ├── PharmacySuggestion.js
│   │   ├── Pharmacy.js
│   │   └── Specialization.js
│   ├── routes/              # API routes
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── clinical.js
│   │   ├── admin.js
│   │   ├── messages.js
│   │   ├── notifications.js
│   │   ├── pharmacy.js
│   │   └── family.js
│   └── utils/               # Utility functions
│       └── encryption.js
│
├── 📁 Support Directories
│   ├── public/               # Static assets
│   ├── uploads/             # File uploads
│   ├── docs/                # Documentation files
│   ├── scripts/             # Development/utility scripts
│   ├── tests/               # Test files
│   └── logs/                # Application logs
│
└── 📁 Development
    ├── node_modules/         # Dependencies
    └── .vscode/             # VS Code settings
```

## 🚀 Benefits of New Structure

### ✅ **Improved Organization**
- **Separation of Concerns**: Core logic separated from utilities and tests
- **Clean Root Directory**: Only essential files at root level
- **Logical Grouping**: Related files grouped together

### ✅ **Better Maintainability**
- **Modular Structure**: Easy to locate and modify specific components
- **Scalable**: Clear places to add new features
- **Import Clarity**: Consistent relative import paths

### ✅ **Enhanced Development Experience**
- **Focused Development**: Work on specific areas without clutter
- **Team Collaboration**: Clear structure for multiple developers
- **Testing Organization**: Dedicated test directory

## 📋 Import Path Standards

### From server.js
```javascript
// Database & Models
const sequelize = require('./src/config/db');
const User = require('./src/models/User');

// Routes
app.use('/api/auth', require('./src/routes/auth'));

// Middleware & Utils
const auth = require('./src/middleware/auth');
const encryption = require('./src/utils/encryption');
```

### From Routes
```javascript
// Models (from src/routes/)
const User = require('../models/User');
const Notification = require('../models/Notification');

// Middleware & Utils (from src/routes/)
const auth = require('../middleware/auth');
const encryption = require('../utils/encryption');
```

### From Models
```javascript
// Database (from src/models/)
const sequelize = require('../config/db');
```

## 🔧 Configuration

- **Environment**: `.env` file at root
- **Database**: `src/config/db.js`
- **Server Entry**: `server.js` at root

## 📝 Notes

- All import paths have been updated to work with the new structure
- Server runs successfully with the organized layout
- Frontend files remain at root for direct serving
- Uploads and public directories stay at root for web accessibility

---

**Status**: ✅ **Project Successfully Reorganized**
