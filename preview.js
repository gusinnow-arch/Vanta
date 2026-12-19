const fs=require('fs'),vm=require('vm'),assert=require('assert')
let out=[]
const mock={box:(x,y,w,h,r,c)=>out.push('<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="#'+c+'"/>'),
txt:(x,y,s,f,c,b)=>out.push('<text x="'+x+'" y="'+(y+f)+'" font-family="DejaVu Sans" font-size="'+f+'" font-weight="'+(b?700:400)+'" fill="#'+c+'">'+s+'</text>'),
line:(p,c,w)=>out.push('<polyline points="'+p.join(' ')+'" fill="none" stroke="#'+c+'" stroke-linecap="round" stroke-linejoin="round" stroke-width="'+w+'"/>'),
area:(p,c)=>out.push('<polygon points="'+p.join(' ')+'" fill="#'+c+'"/>')}
let ctx=vm.createContext({})
vm.runInContext(fs.readFileSync('Vanta.app/Contents/Resources/main.js','utf8'),ctx)
Object.assign(ctx,mock,{total:8*2**30,mem:4.7*2**30,free:188*2**30,disk:476*2**30,power:'От сети',up:'4 ч 27 мин',apps:Array(7),model:'iMac14,4',os:'10.13.6',cpu:24,historyCPU:[9,11,8,14,12,10,17,28,21,24,16,12,16,19,15,12,26,34,29,53,71,42,45,34,24,16,20,19,14,11,14,16,15,20,28,24,22,18,26,22,32,55,47,38,28,20,18,22,15,12,10,15,14,21,18,27,34,29,21,24]})
assert.equal(ctx.parseCPU('  1 4 14 10 76'),24)
assert.equal(ctx.parseCPU(''),null)
assert.equal(ctx.parseMem('page size of 4096\nPages active: 13.\nPages wired down: 4.\nPages occupied by compressor: 3.'),81920)
assert.equal(ctx.parseMem(''),null)
ctx.scene()
;['ff6059','ffbd44','28c840'].forEach((c,i)=>mock.box(14+20*i,12,12,12,6,c))
fs.writeFileSync('preview.svg','<svg xmlns="http://www.w3.org/2000/svg" width="948" height="608">'+out.join('')+'</svg>')
ctx.apps=[];for(let i=0;i<5;i++){ctx.tab=i;ctx.scene();assert(ctx.hits.length>=5)}
vm.runInContext(fs.readFileSync('Vanta.app/Contents/Resources/bridge.js','utf8'),ctx)
ctx.nativeApps=[['Finder','72']];ctx.fillApps()
ctx.tab=0;ctx.paint()
assert.equal(ctx.chooseHit(35,200),'refresh')
assert.equal(ctx.tab,1)
ctx.fillProcesses('  1.2 4096 /Applications/App Name')
assert.equal(ctx.rows[0][0],'App Name')
ctx.folder='/Users/test';ctx.fillSizes('20\t/Users/test\n10\t/Users/test/Test item',false)
assert.equal(ctx.sizes.length,1)
ctx.updateInfo('page size of 4096\nPages active: 13.\nPages wired down: 4.\nPages occupied by compressor: 3.@/dev/disk1 100 30 70 30% /@AC Power 99%',3600)
assert.equal(ctx.free,71680)
assert.equal(ctx.power,'99% · От сети')
for(let i=0;i<80;i++)ctx.updateCPU('10 15 75')
assert.equal(ctx.historyCPU.length,60)
for(let i=0;i<5;i++){ctx.tab=i;assert(ctx.paint().length>10)}
console.log('Tests passed')
