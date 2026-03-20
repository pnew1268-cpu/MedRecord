const fs = require('fs');
const path = require('path');

const modelsDir = path.join(__dirname, 'src', 'models');
const files = fs.readdirSync(modelsDir).filter(f => f.endsWith('.js'));

const snippet = `,\n    createdAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    },\n    updatedAt: {\n        type: DataTypes.DATE,\n        defaultValue: DataTypes.NOW,\n        allowNull: false\n    }`;

files.forEach(file => {
    let content = fs.readFileSync(path.join(modelsDir, file), 'utf8');
    
    if (content.includes(snippet)) {
        content = content.split(snippet).join('');
        fs.writeFileSync(path.join(modelsDir, file), content);
        console.log(`Reverted ${file}`);
    }
});
