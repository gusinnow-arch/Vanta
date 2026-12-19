var W=948,H=608, white='f5f6fc',dim='a0a9be',cyan='62dece',blue='849aff',gold='f6b978',panel='1b1f2c'
var tabs=['Обзор','Процессы','Хранилище','Приложения','Автозапуск'],glyph=['▦','∿','▤','⊞','↗']
var tab=0,page=0,historyCPU=[],cpu=null,mem=null,total=0,disk=0,free=0,power='—',model='Mac',os='',up='',rows=[],apps=[],sizes=[],folder='',note='',hits=[],speed=3
function pct(x){return x==null?'—':Math.round(x)+'%'}
function gb(x){return (x/1073741824).toFixed(1).replace('.',',')+' ГБ'}
function short(s,n){return s.length>n?s.slice(0,n-1)+'…':s}
function hit(x,y,w,h,fn){hits.push([x,y,w,h,fn])}
function chip(x,y,w,label,fn){
 box(x,y,w,32,9,'2a3249');txt(x+13,y+7,label,13,'c1ceff',true);hit(x,y,w,32,fn)
}
function scene(){
 hits=[]
 box(0,0,W,H,0,'121520');box(0,0,193,H,0,'171b27')
 line([[22,68],[33,91]],'818aff',7);line([[33,91],[46,65]],cyan,7)
 txt(59,60,'Vanta',25,white,true)
 tabs.forEach(function(s,i){
 var y=136+i*49
 if(tab===i)box(12,y,169,40,10,'29324c')
 txt(25,y+6,glyph[i],20,i===tab?cyan:dim,true);txt(55,y+10,s,14,i===tab?white:dim,true)
 hit(12,y,169,40,function(){tab=i;page=0;refresh()})
 })
 box(20,505,152,1,0,'303544');txt(22,525,short(model,18),14,white,true);txt(22,551,'macOS '+os,12,dim)
 txt(222,47,tabs[tab],27,white,true)
 if(tab===0){
 chip(788,48,130,'Интервал   '+speed+' с',function(){speed=speed===3?5:speed===5?10:3;historyCPU=[];next=0;render()})
 var ram=total&&mem!=null?mem/total*100:null,used=disk?(disk-free)/disk*100:null
 ;[['Процессор',cpu,cyan,'Загрузка CPU'],['Память',ram,blue,ram==null?'—':gb(mem)+' из '+gb(total)],['Диск',used,gold,disk?gb(free)+' свободно':'—']].forEach(function(a,i){
 var x=222+i*236
 box(x,104,224,129,15,panel);txt(x+16,119,a[0],14,dim,true)
 txt(x+16,144,pct(a[1]),30,white,true);ring(x+181,158,24,a[1]||0,a[2])
 txt(x+16,197,a[3],12,dim)
 hit(x,104,224,129,function(){tab=i===2?2:1;page=0;refresh()})
 })
 box(222,247,696,199,15,panel);txt(241,264,'Активность CPU',16,white,true)
 txt(780,266,'До 60 замеров',12,dim)
 for(var j=0;j<=4;j++){var y=306+26*j;line([[242,y],[853,y]],'303545',1);txt(863,y-8,(100-j*25)+'%',11,dim)}
 var p=historyCPU.map(function(v,i){return [853-(historyCPU.length-1-i)*611/59,410-v*1.04]})
 if(p.length){if(p.length>1){area([[p[0][0],410]].concat(p,[[853,410]]),'214044');line(p,cyan,2.4)}
 box(849,p[p.length-1][1]-4,8,8,4,cyan)}
 else txt(435,341,'Ожидание первого замера…',14,dim)
 box(222,460,696,119,15,panel)
 txt(241,476,'Система',16,white,true)
 ;[['Время работы',up],['Питание',power],['Открытые приложения',String(apps.length)]].forEach(function(a,i){
 txt(241+i*230,510,a[0],12,dim);txt(241+i*230,533,a[1]||'—',16,white,true)
 })
 }else{
 var list=tab===1?rows:tab===2?sizes:tab===3?apps:[]
 if(tab===4){
 box(222,105,696,191,16,panel)
 txt(244,129,'Объекты входа',19,white,true)
 txt(244,172,'В разделе «Пользователи и группы» выбери свою учётную запись.',15,dim)
 txt(244,199,'Открой «Объекты входа» и используй кнопки + и −.',15,dim)
 chip(244,241,210,'Открыть настройки Mac',settings);return
 }
 if(tab===2)chip(757,48,161,'Выбрать папку…',scan)
 if(tab===1)chip(790,48,128,'Обновить',processes)
 if(tab===3)chip(790,48,128,'Открыть .app',launch)
 txt(224,98,tab===1?'По загрузке CPU   ·   до 60 процессов':tab===2?short(note||folder||'Выбери папку для анализа размера вложенных файлов и папок',78):'Запущенные программы   ·   нажми для перехода',13,dim)
 page=Math.max(0,Math.min(page,Math.ceil(list.length/10)-1))
 box(222,129,696,401,15,panel)
 list.slice(page*10,page*10+10).forEach(function(a,i){
 var y=130+i*40
 if(i)box(240,y,658,1,0,'2a3040')
 txt(241,y+10,short(a[0],44),14,white,true);txt(663,y+11,a[1],13,cyan);txt(791,y+11,a[2],13,dim)
 if(a[3])hit(222,y,696,40,a[3])
 })
 if(!list.length)txt(242,155,tab===2?'Нет результатов':'Нет данных',14,dim)
 if(page)chip(222,544,95,'← Назад',function(){page--;render()})
 if((page+1)*10<list.length)chip(811,544,107,'Далее →',function(){page++;render()})
 txt(537,551,(page+1)+' / '+Math.max(1,Math.ceil(list.length/10)),14,dim)
 }
}
var app,win,canvas,delegate,status,timer,next=0,jobs={},controls=[]
function rect(x,y,w,h){return $.NSMakeRect(x,H-y-h,w,h)}
function pt(a){return $.NSMakePoint(a[0],H-a[1])}
function color(c){var n=parseInt(c,16);return $.NSColor.colorWithCalibratedRedGreenBlueAlpha((n>>16)/255,((n>>8)&255)/255,(n&255)/255,1)}
function box(x,y,w,h,r,c){color(c).setFill;$.NSBezierPath.bezierPathWithRoundedRectXRadiusYRadius(rect(x,y,w,h),r,r).fill}
function path(points){var b=$.NSBezierPath.bezierPath;b.moveToPoint(pt(points[0]));for(var i=1;i<points.length;i++)b.lineToPoint(pt(points[i]));return b}
function line(points,c,w){var b=path(points);b.lineWidth=w;b.lineJoinStyle=1;b.lineCapStyle=1;color(c).setStroke;b.stroke}
function area(points,c){var b=path(points);b.closePath;color(c).setFill;b.fill}
function ring(x,y,r,v,c){
 function arc(f,col){var pts=[];for(var i=0;i<=100;i++){var t=i*f*Math.PI/5000;pts.push([x+r*Math.sin(t),y-r*Math.cos(t)])}line(pts,col,5)}
 arc(100,'33394b');if(v)arc(v,c)
}
function txt(x,y,s,size,c,bold){
 var attrs=$.NSMutableDictionary.alloc.init
 attrs.setObjectForKey(bold?$.NSFont.boldSystemFontOfSize(size):$.NSFont.systemFontOfSize(size),$.NSFontAttributeName)
 attrs.setObjectForKey(color(c),$.NSForegroundColorAttributeName)
 $(String(s)).drawAtPointWithAttributes(pt([x,y+size*1.25]),attrs)
}
function render(){
 if(!win.isVisible)return
 var image=$.NSImage.alloc.initWithSize($.NSMakeSize(W,H))
 image.lockFocus
 try{scene()}finally{image.unlockFocus}
 canvas.image=image
 controls.forEach(function(b){b.removeFromSuperview});controls=[]
 hits.forEach(function(a,i){
 var b=$.NSButton.alloc.initWithFrame(rect(a[0],a[1],a[2],a[3]))
 b.title='';b.bordered=false;b.transparent=true;b.target=delegate;b.action='press:';b.tag=i
 win.contentView.addSubview(b);controls.push(b)
 })
}
function task(key,command,args,done){
 if(jobs[key])return
 var t=$.NSTask.alloc.init,p=$.NSPipe.pipe
 t.launchPath='/bin/bash';t.arguments=$(['-c',command,'vanta'].concat(args));t.standardOutput=p;t.standardError=$.NSFileHandle.fileHandleWithNullDevice
 t.launch;jobs[key]=[t,p,done]
}
function readJobs(){
 Object.keys(jobs).forEach(function(k){
 var job=jobs[k];if(job[0].isRunning)return
 delete jobs[k]
 var d=job[1].fileHandleForReading.readDataToEndOfFile
 var str=$.NSString.alloc.initWithDataEncoding(d,$.NSUTF8StringEncoding)
 job[2](str.isNil()?'':ObjC.unwrap(str),job[0].terminationStatus)
 })
}
function parseCPU(s){
 var a=s.trim().split(/\s+/).slice(-3).map(Number)
 return a.length===3&&Math.abs(a[0]+a[1]+a[2]-100)<=2&&a[2]>=0&&a[2]<=100?100-a[2]:null
}
function parseMem(s){
 var pageSize=/page size of (\d+)/.exec(s),sum=0
 if(!pageSize)return null
 var keys=['Pages active','Pages wired down','Pages occupied by compressor']
 for(var i=0;i<keys.length;i++){var a=new RegExp(keys[i]+':\\s*(\\d+)').exec(s);if(!a)return null;sum+=Number(a[1])}
 return Math.min(total,sum*Number(pageSize[1]))
}
function sample(){
 task('cpu','/usr/sbin/iostat -d -C -w 1 -c 2 | /usr/bin/tail -1',[],function(s){
 cpu=parseCPU(s)
 if(cpu!=null){historyCPU.push(cpu);if(historyCPU.length>60)historyCPU.shift()}
 status.button.title='V  '+pct(cpu)
 if(tab===0)render()
 })
 if(!win.isVisible)return
 if(tab===1)processes()
 if(tab!==0)return
 running()
 task('info','/usr/bin/vm_stat; echo @; /bin/df -k / | /usr/bin/tail -1; echo @; /usr/bin/pmset -g batt',[],function(s){
 var parts=s.split('@'),a=(parts[1]||'').trim().split(/\s+/),bat=parts[2]||'',m=/(\d+%)/.exec(bat)
 mem=parseMem(parts[0]);disk=Number(a[1])*1024;free=Number(a[3])*1024
 power=(m?m[1]+' · ':'')+(/AC Power/.test(bat)?'От сети':/Battery Power/.test(bat)?'Батарея':'—')
 var seconds=$.NSProcessInfo.processInfo.systemUptime
 up=Math.floor(seconds/3600)+' ч '+Math.floor(seconds/60%60)+' мин'
 if(tab===0)render()
 })
}
function processes(){
 task('ps',"/bin/ps -A -o %cpu=,rss=,comm= | /usr/bin/sort -nr | /usr/bin/head -60 | /usr/bin/cut -c1-180",[],function(s){
 rows=[]
 s.split('\n').forEach(function(l){
 var m=/^\s*([\d.]+)\s+(\d+)\s+(.+)$/.exec(l)
 if(m)rows.push([m[3].split('/').pop(),m[1]+'% CPU',Math.round(m[2]/1024)+' МБ'])
 })
 if(tab===1)render()
 })
}
function running(){
 apps=[]
 var a=$.NSWorkspace.sharedWorkspace.runningApplications
 for(var i=0;i<a.count;i++){
 var item=a.objectAtIndex(i)
 if(item.activationPolicy===0)(function(o){apps.push([ObjC.unwrap(o.localizedName)||'App','PID '+o.processIdentifier,'Перейти ↗',function(){o.activateWithOptions(3)}])})(item)
 }
 apps.sort(function(a,b){return a[0].localeCompare(b[0])})
}
function choose(dir){
 var p=$.NSOpenPanel.openPanel;p.canChooseDirectories=dir;p.canChooseFiles=!dir;p.allowsMultipleSelection=false
 if(!dir){p.allowedFileTypes=$(['app']);p.directoryURL=$.NSURL.fileURLWithPath('/Applications')}
 if(p.runModal===1)return ObjC.unwrap(p.URL.path)
 return ''
}
function launch(){var file=choose(false);if(file)$.NSWorkspace.sharedWorkspace.openFile(file)}
function settings(){$.NSWorkspace.sharedWorkspace.openURL($.NSURL.URLWithString('x-apple.systempreferences:com.apple.preference.users'))}
function scan(){
 if(jobs.du)return
 var dir=choose(true);if(!dir)return
 folder=dir;note='Сканирование…  '+dir;sizes=[];page=0;render()
 task('du',"/usr/bin/du -akx -d 1 \"$1\" | /usr/bin/sort -nr | /usr/bin/head -61 | /usr/bin/cut -c1-220; exit ${PIPESTATUS[0]}",[dir],function(s,code){
 s.split('\n').forEach(function(l){
 var m=/^(\d+)\s+(.+)$/.exec(l)
 if(!m||m[2]===dir||m[2].length>=219||m[2].indexOf(dir==='/'?'/':dir+'/')!==0)return
 var file=m[2],k=Number(m[1])
 sizes.push([file.split('/').pop(),k>=1048576?gb(k*1024):Math.ceil(k/1024)+' МБ','Finder ↗',function(){$.NSWorkspace.sharedWorkspace.selectFileInFileViewerRootedAtPath(file,'')}])
 })
 note=(code?'Часть данных недоступна · ':'До 60 крупнейших · ')+dir;if(tab===2)render()
 })
}
function refresh(){if(tab===3||tab===0)running();if(tab===1)processes();if(tab===0)next=0;render()}
function show(){app.activateIgnoringOtherApps(true);win.makeKeyAndOrderFront(null);refresh()}
function tick(){
 readJobs()
 if(Date.now()>=next){next=Date.now()+1000*(win.isVisible?speed:10);sample()}
}
function run(argv){
 ObjC.import('Cocoa')
 ObjC.registerSubclass({name:'VantaActions',methods:{
 'press:':{types:['void',['id']],implementation:function(sender){var a=hits[sender.tag];if(a)a[4]()}},
 'updateVanta:':{types:['void',['id']],implementation:function(){tick()}},
 'reveal:':{types:['void',['id']],implementation:function(){show()}}
 }})
 delegate=$.VantaActions.alloc.init
 app=$.NSApplication.sharedApplication;app.setActivationPolicy(0)
 app.applicationIconImage=$.NSImage.alloc.initWithContentsOfFile(argv[0]+'/Vanta.icns')
 win=$.NSWindow.alloc.initWithContentRectStyleMaskBackingDefer($.NSMakeRect(0,0,W,H),1|2|4|32768,2,false)
 win.title='Vanta';win.titleVisibility=1;win.titlebarAppearsTransparent=true;win.movableByWindowBackground=true;win.releasedWhenClosed=false
 win.backgroundColor=color('121520');win.center
 canvas=$.NSImageView.alloc.initWithFrame(rect(0,0,W,H));win.contentView.addSubview(canvas)
 status=$.NSStatusBar.systemStatusBar.statusItemWithLength(-1)
 status.button.title='Vanta'
 function menu(){
 var m=$.NSMenu.alloc.initWithTitle('Vanta')
 var open=m.addItemWithTitleActionKeyEquivalent('Открыть Vanta','reveal:','o');open.target=delegate
 m.addItemWithTitleActionKeyEquivalent('Закрыть окно','performClose:','w')
 m.addItemWithTitleActionKeyEquivalent('Выйти из Vanta','terminate:','q')
 return m
 }
 status.menu=menu()
 var main=$.NSMenu.alloc.initWithTitle('Main'),root=main.addItemWithTitleActionKeyEquivalent('Vanta',null,'')
 root.submenu=menu();app.mainMenu=main
 total=Number($.NSProcessInfo.processInfo.physicalMemory)
 task('model','/usr/sbin/sysctl -n hw.model; /usr/bin/sw_vers -productVersion',[],function(s){var a=s.trim().split('\n');model=a[0]||'Mac';os=a[1]||'';render()})
 show();tick()
 timer=$.NSTimer.scheduledTimerWithTimeIntervalTargetSelectorUserInfoRepeats(0.75,delegate,'updateVanta:',null,true)
 app.run
}
