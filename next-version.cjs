// Release numbers advance 1.1 ... 1.9, then 2.0.
const {version}=require('./package.json');
const [major,minor]=version.split('.').map(Number);
console.log(minor===9?`${major+1}.0.0`:`${major}.${minor+1}.0`);
