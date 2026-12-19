var output=[],action='',selected=''
function box(x,y,w,h,r,c){output.push(['box',x,y,w,h,r,c])}
function txt(x,y,s,f,c,b){output.push(['txt',x,y,String(s),f,c,!!b])}
function line(p,c,w){output.push(['line',p,c,w])}
function area(p,c){output.push(['area',p,c])}
function paint(){output=[];scene();return output}
function render(){}
function refresh(){action='refresh'}
function settings(){action='settings'}
function scan(){action='scan'}
function launch(){action='launch'}
function processes(){action='processes'}
function chooseHit(x,y){
 action=''
 hits.some(function(a){if(x<a[0]||y<a[1]||x>a[0]+a[2]||y>a[1]+a[3])return false;a[4]();return true})
 return action
}
function fillApps(){
 apps=nativeApps.map(function(a){return [a[0],'PID '+a[1],'Перейти ↗',function(){action='activate';selected=a[1]}]})
 apps.sort(function(a,b){return a[0].localeCompare(b[0])})
}
function updateCPU(s){
 cpu=parseCPU(s)
 if(cpu!=null){historyCPU.push(cpu);if(historyCPU.length>60)historyCPU.shift()}
 return pct(cpu)
}
function updateInfo(s,seconds){
 var parts=s.split('@'),a=(parts[1]||'').trim().split(/\s+/),bat=parts[2]||'',m=/(\d+%)/.exec(bat)
 mem=parseMem(parts[0]);disk=Number(a[1])*1024;free=Number(a[3])*1024
 power=(m?m[1]+' · ':'')+(/AC Power/.test(bat)?'От сети':/Battery Power/.test(bat)?'Батарея':'—')
 up=Math.floor(seconds/3600)+' ч '+Math.floor(seconds/60%60)+' мин'
}
function fillProcesses(s){
 rows=[]
 s.split('\n').forEach(function(l){
 var m=/^\s*([\d.]+)\s+(\d+)\s+(.+)$/.exec(l)
 if(m)rows.push([m[3].split('/').pop(),m[1]+'% CPU',Math.round(m[2]/1024)+' МБ'])
 })
}
function fillSizes(s,partial){
 sizes=[]
 s.split('\n').forEach(function(l){
 var m=/^(\d+)\s+(.+)$/.exec(l)
 if(!m||m[2]===folder||m[2].indexOf(folder==='/'?'/':folder+'/')!==0)return
 var file=m[2],k=Number(m[1])
 sizes.push([file.split('/').pop(),k>=1048576?gb(k*1024):Math.ceil(k/1024)+' МБ','Finder ↗',function(){action='finder';selected=file}])
 })
 note=(partial?'Часть данных недоступна · ':'До 60 крупнейших · ')+folder
}
