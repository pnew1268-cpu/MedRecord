const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'src', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

files.forEach(file => {
    const filePath = path.join(modelsDir, file);
    let content = fs.readFileSync(filePath, 'utf8');

    // Skip if already added
    if (content.includes('defaultValue: DataTypes.NOW') || content.includes('defaultValue: Sequelize.NOW')) {
        console.log(`Skipping ${file}`);
        return;
    }

    // Find the last occurrence of "module.exports"
    const exportIndex = content.lastIndexOf('module.exports');
    if (exportIndex === -1) {
        console.log(`Could not find module.exports in ${file}`);
        return;
    }

    // From the end of file to exportIndex, find the last "});"
    const textBeforeExport = content.slice(0, exportIndex);
    const lastBraceIndex = textBeforeExport.lastIndexOf('});');

    if (lastBraceIndex === -1) {
        console.log(`Could not find closing brace before module.exports in ${file}`);
        return;
    }

    const snippet = `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }\n`;
    
    // Inject right before the '});'
    const newContent = textBeforeExport.slice(0, lastBraceIndex) + snippet + textBeforeExport.slice(lastBraceIndex) + content.slice(exportIndex);
    
    fs.writeFileSync(filePath, newContent, 'utf8');
    console.log(`Successfully updated ${file}`);
});
