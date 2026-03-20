const fs = require('fs');
let txt = fs.readFileSync('src/models/User.js', 'utf8');
txt = txt.split('120: }, {')[0];
// Looking at the view_file dump, the real source doesn't have "120: }, {".
// Let's use a regex that matches the start of the `hooks:` definition.
const matchStr = '}, {\r\n    hooks: {\n';
const matchStr2 = '}, {\n    hooks: {\n';
const matchStr3 = '}, {\r\n    hooks: {\r\n';

let splitArr = txt.split(matchStr);
if (splitArr.length < 2) splitArr = txt.split(matchStr2);
if (splitArr.length < 2) splitArr = txt.split(matchStr3);

if (splitArr.length >= 2) {
    const before = splitArr[0];
    const newEnd = `},
    createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false
    },
    updatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false
    }
}, {
    hooks: {
        beforeCreate: async (user) => {
            if (user.password) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('password')) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

User.prototype.comparePassword = function (candidatePassword) {
    console.log('[USER] Comparing password for ' + this.id);
    console.log('[USER] Candidate password length: ' + candidatePassword?.length);
    console.log('[USER] Stored hash start: ' + this.password?.substring(0, 10) + '...');
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = User;
`;
    fs.writeFileSync('src/models/User.js', before + newEnd);
    console.log("SUCCESS");
} else {
    console.log("FAILED TO FIND HOOKS");
    // Fallback: If hooks was entirely wiped somehow, we'll just reconstruct the end.
    // Let's just find the end of the `schedule` property.
    const scheduleMatch = txt.indexOf('setDataValue(\'schedule\', JSON.stringify(val));');
    if (scheduleMatch !== -1) {
        const endOfSchedule = txt.indexOf('}', scheduleMatch) + 1;
        const endOfProp = txt.indexOf('}', endOfSchedule) + 1;
        const newEnd = `
    },
    createdAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false
    },
    updatedAt: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
        allowNull: false
    }
}, {
    hooks: {
        beforeCreate: async (user) => {
            if (user.password) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        },
        beforeUpdate: async (user) => {
            if (user.changed('password')) {
                user.password = await bcrypt.hash(user.password, 10);
            }
        }
    }
});

User.prototype.comparePassword = function (candidatePassword) {
    console.log('[USER] Comparing password for ' + this.id);
    console.log('[USER] Candidate password length: ' + candidatePassword?.length);
    console.log('[USER] Stored hash start: ' + this.password?.substring(0, 10) + '...');
    return bcrypt.compare(candidatePassword, this.password);
};

module.exports = User;
`;
        fs.writeFileSync('src/models/User.js', txt.slice(0, endOfProp) + newEnd);
        console.log("SUCCESS via Fallback");
    }
}
