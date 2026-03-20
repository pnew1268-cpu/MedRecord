const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'src', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

files.forEach(file => {
    let content = fs.readFileSync(path.join(modelsDir, file), 'utf8');
    
    // Check if we need to add Sequelize import
    const hasSequelizeImport = content.includes('const { DataTypes } = require(\'sequelize\')') || 
                               content.includes('const { Sequelize, DataTypes } = require(\'sequelize\')') ||
                               content.includes('const Sequelize =') ||
                               content.includes('{ DataTypes, Sequelize }');

    if (!hasSequelizeImport) {
        // If it imports DataTypes, just ensure Sequelize is also there, though DataTypes.NOW is equivalent
    }

    if (content.includes('createdAt:') && content.includes('updatedAt:')) {
        return; // Already has it
    }

    // Attempt to inject at the end of the define object
    // Usually it ends with:
    //    }
    // });
    // Or similar.
    
    // We can replace "});\n\nmodule.exports =" or similar.
    // A better way: find the last property definition before the end of the sequelize.define call.
    
    // If we only add it before "});", it might be missing a comma if the last property doesn't have one.
    
    // Let's use a simpler Regex approach assuming standard formatting
    
    let injected = false;
    content = content.replace(/(\n\s*\}\s*)\}\s*\);\s*module\.exports/g, (match, p1) => {
        injected = true;
        return `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }${p1}});\n\nmodule.exports`;
    });
    
    if (injected) {
        fs.writeFileSync(path.join(modelsDir, file), content);
        console.log(`Updated ${file}`);
    } else {
        // try another pattern
        content = content.replace(/(\n\s*\}\s*\}\s*);\s*$/, (match) => {
            injected = true;
            return `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }\n});\n`;
        });
        
        // try another
        if (!injected) {
            content = content.replace(/(\}\s*);\s*module\.exports\s*=/g, (match) => {
                injected = true;
                return `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }\n});\nmodule.exports =`;
            });
        }
        
        if (injected) {
            fs.writeFileSync(path.join(modelsDir, file), content);
            console.log(`Updated ${file} with fallback pattern`);
        } else {
            console.log(`Could not inject into ${file}`);
        }
    }
});
