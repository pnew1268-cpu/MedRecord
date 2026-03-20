const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'src', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

const snippet = `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }`;

files.forEach(file => {
    const filePath = path.join(modelsDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    if (content.includes('defaultValue: DataTypes.NOW')) return;

    if (file === 'User.js') {
        const replaceTarget = /\}\s*\)\s*;\s*User\.prototype\.comparePassword/;
        if (replaceTarget.test(content)) {
            content = content.replace(replaceTarget, (match) => {
                // The match is something like "} });\n\nUser.prototype..." 
                // Wait, it's actually `} });\nUser.prototype...`
                // Let's just insert before the `});`
                // The match starts at the `}` of the last hook.
                return `}${snippet}\n});\nUser.prototype.comparePassword`;
            });
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated User.js`);
        } else {
            console.log('Failed to update User.js');
        }
    } else {
        const exportIdx = content.lastIndexOf('module.exports');
        if (exportIdx === -1) return;
        
        const before = content.slice(0, exportIdx);
        const lastBrace = before.lastIndexOf('});');
        if (lastBrace === -1) return;
        
        const after = content.slice(exportIdx);
        const modifiedBefore = before.slice(0, lastBrace) + snippet + '\n});\n' + before.slice(lastBrace + 3);
        
        fs.writeFileSync(filePath, modifiedBefore + after, 'utf8');
        console.log(`Updated ${file}`);
    }
});
