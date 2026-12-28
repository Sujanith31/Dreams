import {mkdirSync, cpSync, copyFileSync} from 'node:fs'
mkdirSync('dist/vendor',{recursive:true})
cpSync('src','dist',{recursive:true})
for (const file of ['three.core.js','three.module.js']) copyFileSync('node_modules/three/build/'+file,'dist/vendor/'+file)
copyFileSync('node_modules/three/LICENSE','dist/vendor/LICENSE.txt')
