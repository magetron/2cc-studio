// Chinese interface (简体中文). Only the interface is translated: buttons, tabs, labels,
// room names and messages. Product names, idea write-ups and notes stay in English.
// Open with ?lang=zh (or ?lang=en); the choice is kept in this browser. Without either,
// a browser set to Chinese gets Chinese.
const zhUI=(()=>{
 try{
   const asked=new URLSearchParams(location.search).get('lang');
   if(asked){localStorage.setItem('2cc.lang',asked.startsWith('zh')?'zh':'en');return asked.startsWith('zh')}
   const kept=localStorage.getItem('2cc.lang');
   return kept?kept==='zh':/^zh/i.test(navigator.language||'');
 }catch{return false}
})();
const zhText=new Map(Object.entries({
 // Header and views
 'View':'视图','3D view':'3D 视图','Plan':'平面图','Walk':'漫游','Rooms':'房间',
 'Undo (Ctrl + Z)':'撤销 (Ctrl + Z)','Undo':'撤销','Redo (Ctrl + Shift + Z)':'重做 (Ctrl + Shift + Z)','Redo':'重做',
 'Save':'保存','Hide panel':'隐藏面板','Show panel':'显示面板','Interior studio':'室内设计工作室',
 'Interactive 3D apartment':'可交互的 3D 公寓','Advert camera angle':'房源照片视角',
 'Change viewpoint and keep your layout':'切换视角，保留当前布局','Photo angles':'照片视角',
 'TV wall':'电视墙','Breakfast bar':'早餐吧台','Sofa front':'沙发正面',
 'Switch to the furniture, fittings and soft daylight from the listing':'换成房源照片里的家具、装修和柔和日光',
 'Use listed layout':'用房源原布局','Swap':'替换','Swap in HD':'在高清视图中替换','Item to swap':'要替换的物品',
 'Previous choices':'上一组','More choices':'更多选择','Close swaps':'关闭替换','Done':'完成',
 'Walk controls':'漫游控制','Walk forward':'向前走','Turn left':'左转','Walk back':'向后走','Turn right':'右转',
 'Cutaway':'剖视','First floor':'二楼','Approximate':'近似','Go to room':'前往房间',
 'View the room at eye level with high-resolution lighting':'以人眼高度查看房间，使用高清光照',
 'HD view':'高清视图','Rendering…':'渲染中…','Save PNG':'保存 PNG','Lighting':'光照','Illustrative lighting':'示意光照',
 'Sunlight':'阳光','Soft sky':'柔和天光','Lamplight':'灯光','Zoom out':'缩小','Reset view':'重置视角','Zoom in':'放大',
 'Loading the flat…':'正在加载公寓…','Back to 3D':'返回 3D',
 'Hold the camera still for the final image':'保持镜头不动以生成最终图像','Could not save this image.':'无法保存此图像。',
 // Hints
 'Scroll to zoom':'滚轮缩放','Pinch to zoom':'双指缩放','W A S D to move':'W A S D 移动','Hold the arrows to move':'按住箭头移动',
 'Drag to look':'拖动环视','Esc to exit':'Esc 退出','Click two points':'点击两个点','Tap two points':'轻点两个点',
 'Click again':'再次点击','Tap again':'再次轻点','Click again to restart':'再次点击重新开始',
 'Drag furniture to move':'拖动家具移动','Drag floor to pan':'拖动地面平移','Drag floor to orbit':'拖动地面旋转',
 'Drag to orbit':'拖动旋转','Select an item':'选择物品','Select a fitting':'选择洁具','drag to adjust':'拖动调整',
 'Finish measuring':'结束测量','Measure on plan':'在平面图上测量',
 // Panel tabs
 'Panel':'面板','Ideas':'方案','Furniture':'家具','Style':'风格',
 'Ready-made layouts for each room, with costs':'每个房间的现成布局及费用',
 'Swap or add IKEA pieces':'替换或添加宜家家具','Furniture sets, colours and what to show':'家具组合、配色和显示选项',
 // Rooms
 'Living room':'客厅','Kitchen':'厨房','Living & kitchen':'客厅与厨房','Living / kitchen':'客厅 / 厨房',
 'Living room and kitchen as one space':'客厅和厨房作为一个空间','Bedroom':'卧室','Main bedroom':'主卧',
 'Walk-in wardrobe':'衣帽间','Wardrobe':'衣帽间','Walk-in':'衣帽间','Office':'书房','Study':'书房',
 'Office / bed 2':'书房 / 次卧','Office / bedroom 2':'书房 / 次卧','Shower room':'淋浴间','Shower':'淋浴间',
 'Entrance hall':'门厅','Hall':'门厅','Living':'客厅','Whole flat':'整套公寓','L-shaped':'L 形','Off bedroom':'连着卧室',
 // Ideas
 'Layout ideas':'布局方案','Room layouts':'房间布局','Storage ideas':'收纳方案','View cost breakdown':'查看费用明细',
 'Tables':'餐桌','Choose a plan to try it in this room. Choose another room to combine layouts.':'选择一个方案在此房间试用。再选其他房间可组合布局。',
 '‹ Previous':'‹ 上一个','Next ›':'下一个 ›','Pull chairs out 30 cm':'椅子拉出 30 厘米','Slide chairs back in':'把椅子推回去',
 'Try dining tables':'试试餐桌','See in HD':'高清查看','Check space':'检查空间','Edit room':'编辑房间',
 'Dashed areas show clear floor with fronts closed. Leave space to open doors and drawers and stand back. Measurements are approximate.':
   '虚线区域为柜门关闭时的空地。请为开门、拉抽屉和站立留出空间。尺寸为近似值。',
 'TV remounting':'电视重新安装','3–4 h labour':'3–4 小时人工',
 'Restore my starting layout':'恢复我的初始布局','A choice changes this room only. Undo steps back one change.':'每次选择只改变此房间。撤销可退回一步。',
 'Remove a piece before trying this layout.':'试用此布局前请先移除一件家具。',
 'Try a storage layout in this room. It replaces the furniture here and keeps your other rooms.':'在此房间试用收纳布局。会替换这里的家具，其他房间保持不变。',
 'Compare fittings at the existing plumbing positions. Costs cover products only.':'按现有水管位置比较洁具。费用仅含产品。',
 'No new pieces':'没有新家具','Console overlap':'边桌重叠','adjust the furniture in Plan':'请在平面图中调整家具',
 'choose one':'选一个','guest night':'宴客之夜','with chairs out':'椅子拉出时','full chair footprints':'椅子完整占地',
 'No clear strip between rows. The chairs pass side by side.':'两排之间没有空出的通道，椅子并排相接。',
 // Room panel
 'Room items':'房间物品','IKEA storage':'宜家收纳','Wall storage':'墙面收纳','Placement':'摆放','↻ Rotate':'↻ 旋转','+ Copy':'+ 复制','Remove':'移除',
 'Try an unlisted size by scaling this design. Custom dimensions have no IKEA price.':'缩放此设计可试用目录外的尺寸。自定义尺寸没有宜家价格。',
 'Width (cm)':'宽 (厘米)','Depth (cm)':'深 (厘米)','Height (cm)':'高 (厘米)','Apply custom size':'应用自定义尺寸',
 'Search IKEA storage':'搜索宜家收纳','Search BILLY, oak, glass…':'用英文搜索：BILLY、oak、glass…','Storage category':'收纳类别',
 'All types':'所有类型','More filters':'更多筛选','Sort storage':'收纳排序','Sort by type':'按类型排序','Lowest price':'价格最低',
 'Narrowest':'最窄','Shallowest':'最浅','Max W (cm)':'最大宽 (厘米)','Max D (cm)':'最大深 (厘米)','Max H (cm)':'最大高 (厘米)','Any':'不限',
 'Only show clear placements':'只显示放得下的位置',
 'Checks floor space only. Allow for doors, fixings, sockets and installation clearances.':'只检查地面空间。请另外考虑门、固定件、插座和安装间隙。',
 'Clear filters':'清除筛选','Kitchen ends, along the sink wall':'厨房止于水槽墙一侧','Dining for guests':'宴客用餐',
 'layouts and space check':'布局与空间检查','Ways to seat six, everyday and on a guest night.':'六人就座的几种方式：日常和宴客之夜。',
 'Setup':'设置','Everyday':'日常','Guests':'宴客','Space check':'空间检查','for what is in the room now':'针对房间现有物品',
 'Shower room designs':'淋浴间设计','Feature tiles':'装饰瓷砖','Metalwork':'五金',
 'Select an item here or in the view to see its IKEA alternatives.':'在这里或视图中选择物品，查看宜家替代品。',
 'Select a fitting here or in the view to see its alternatives.':'在这里或视图中选择洁具，查看替代品。',
 'Select a design to swap it in.':'选择一个设计进行替换。','Mirror base above floor':'镜子底边离地高度',
 'IKEA UK ↗':'宜家英国 ↗','IKEA ↗':'宜家 ↗','Browse all IKEA storage ↗':'浏览全部宜家收纳 ↗','on IKEA UK':'宜家英国',
 'Add an IKEA piece':'添加宜家家具','Add a new piece':'添加新家具','Category to add':'添加类别','custom size':'自定义尺寸','Custom size':'自定义尺寸',
 'No furniture in this room.':'此房间没有家具。','Nothing movable in this room yet. Add an IKEA piece below.':'此房间还没有可移动的家具。请在下方添加宜家家具。',
 'Remove a piece before adding another.':'请先移除一件再添加。','No matches. Clear the filters or choose another wall.':'没有匹配。请清除筛选或换一面墙。',
 'Swaps keep the back edge in place. Choose Add for another piece.':'替换时保持后沿位置不变。要多放一件请选“添加”。',
 'Check the cabinet dimensions.':'请核对柜子尺寸。','try a smaller size or move the unit':'试试更小的尺寸或移动柜子',
 'move the piece to clear it.':'移动这件家具以腾出空间。','W × D × H':'宽 × 深 × 高',
 'IKEA UK names, sizes and prices as of 17/12/2026. Shapes and colours are approximate. Check the room, door swings and services before ordering.':
   '宜家英国的名称、尺寸和价格截至 2026/12/17。形状和颜色为近似。下单前请核对房间、开门范围和水电位置。',
 'Assumes reuse of advertised furniture. IKEA UK prices, 18 Dec 2026. Excludes delivery, assembly, electronics, removal, electrical work, plumbing and bathroom installation.':
   '假设沿用房源中的家具。宜家英国价格，2026 年 12 月 18 日。不含配送、组装、电器、搬运、电工、水管和浴室安装。',
 // Furniture pane
 'Selected':'已选','Select a piece in the apartment':'在公寓中选择一件家具','Focus':'聚焦','Rotate 90° (R)':'旋转 90° (R)','Copy':'复制',
 'Position & rotation':'位置与角度','Across (cm)':'横向 (厘米)','Down (cm)':'纵向 (厘米)','Angle (°)':'角度 (°)',
 'From the plan’s top left. Use arrow keys to move by 1 cm or Shift + arrow for 10 cm.':'从平面图左上角起算。方向键每次移动 1 厘米，Shift + 方向键移动 10 厘米。',
 'Select a piece in the view or choose one above to swap it.':'在视图中选择家具，或在上方选择，即可替换。',
 'Search catalogue':'搜索目录','Search IKEA UK':'用英文搜索宜家英国','Filter catalogue':'筛选目录','All pieces':'全部家具','All storage':'全部收纳',
 'Dining':'餐桌','Chairs':'椅子','Benches':'长凳','Sofas':'沙发','Armchairs':'扶手椅','Coffee':'茶几','Side':'边桌','Media':'电视柜',
 'Rugs':'地毯','Beds':'床','Bedside':'床头柜','Desks':'书桌','Office chairs':'办公椅','Bookcases':'书架','Cubes':'格子柜','Cabinets':'柜子',
 'Sideboards':'餐边柜','Display':'展示柜','Drawers':'抽屉柜','Wardrobes':'衣柜','Shoe storage':'鞋柜','Office storage':'办公收纳',
 'Shelving':'置物架','Kitchen units':'厨房柜','Boxes':'收纳盒','Original':'原有',
 'Dining table':'餐桌','Chair':'椅子','Bench':'长凳','Sofa':'沙发','Armchair':'扶手椅','Coffee table':'茶几','Side table':'边桌',
 'TV unit':'电视柜','Rug':'地毯','Bed':'床','Bedside table':'床头柜','Desk':'书桌','Office chair':'办公椅',
 'Drag a picture onto the floor to add it. Swap replaces the selected piece.':'把图片拖到地面即可添加。“替换”会换掉选中的家具。',
 'No matching pieces. Try another name or clear the filter.':'没有匹配的家具。换个名称或清除筛选。',
 'Need another size? Make a custom table':'需要其他尺寸？定制一张桌子','Table shape':'桌面形状','Rectangular':'长方形','Round':'圆形',
 'Table finish':'桌面材质','Oak':'橡木','Black':'黑色','Width':'宽','(cm)':'(厘米)','Add table':'添加桌子','Swap selected':'替换选中',
 'Custom sizes scale the whole model, including the legs.':'自定义尺寸会整体缩放模型，包括桌腿。',
 'Independent scale models based on IKEA UK measurements. Select a product name to see the original. Check clearances on site.':
   '根据宜家英国尺寸制作的独立比例模型。点击产品名称查看原品。请实地核对间距。',
 'Choose a piece':'选择家具','In use':'使用中','Select a piece first':'请先选择家具','None':'无','Remove this piece':'移除这件家具',
 'Drag onto the floor to place':'拖到地面放置','Use Plan, 3D or a room view to drop a piece.':'请在平面图、3D 或房间视图中放置家具。',
 // Style pane
 'Furniture set':'家具组合','Choose a furniture set':'选择家具组合','As listed':'房源原样','More floor space':'更多地面空间',
 'Relaxed evenings':'轻松夜晚','Work & guests':'办公与待客','Guest bedroom':'客房','Light oak & sage':'浅橡木与鼠尾草绿','Custom mix':'自定义组合',
 'By the hall':'靠门厅','Bedroom partition':'卧室隔断','No screen':'不放电视','View the listing in HD':'高清查看房源',
 'Colours':'配色','Colour palette':'调色板','Listing colours':'房源配色','Sage & oak':'鼠尾草绿与橡木','Clay & walnut':'陶土与胡桃木',
 'Chalk & ink':'白垩与墨色','Sage & brass':'鼠尾草绿与黄铜','Pale stone':'浅色石材','Clay & ink':'陶土与墨色','Deep blue':'深蓝','Custom':'自定义',
 'Walls':'墙面','Boards':'地板','Seating':'座椅','Living rug':'客厅地毯','Media unit':'电视柜','Main bed':'主卧床',
 'Office / guest room':'书房 / 客房','guest room':'客房','Study chair':'书房椅','Study rug':'书房地毯','Window seat':'窗边座',
 // Room items and the space check in Rooms
 '+ Add to room':'+ 添加到房间','As now':'保持现状','Clear':'通畅','Door swing':'开门范围','Sofa to the TV':'沙发到电视',
 'Seats at the table':'餐桌座位','Free floor in front of the kitchen units':'厨房柜前的空地','aim for 1 m':'建议 1 米',
 'Room to pull out a chair':'拉出椅子的空间','aim for 75 cm from the table edge':'建议离桌边 75 厘米',
 'Narrowest point, living-room door to the hob':'最窄处：客厅门到灶台','aim for 80 cm, 60 cm on a guest night':'建议 80 厘米，宴客时 60 厘米',
 'Living room light':'客厅灯','Kitchen light':'厨房灯','Ceiling light':'吸顶灯','Wall lights':'壁灯','Corner shelving':'转角置物架',
 'Plant stand':'花架','Kitchen fronts':'橱柜门板','Worktop':'台面','Kitchen tap':'厨房龙头','Open shelf':'开放搁板',
 'Curtains':'窗帘','Open storage':'开放式收纳','Office cupboard':'书房柜','Mirror':'镜子','Runner':'走廊地毯',
 'Hall cupboards':'门厅柜','Enclosure':'淋浴房','Vanity':'洗手台','Shower set':'淋浴套装','Twin cabinet':'双门柜','Original size':'原尺寸',
 'Room':'房间','Turn 90°':'转 90°','Above':'俯视','Eye level':'平视','Mirror wall':'镜子墙','Shower wall':'淋浴墙',
 'Show':'显示','Furnished':'带家具','Empty':'空房','Wall height':'墙高','Low':'低','Full':'全高',
 'Table styling & cushions':'桌面摆设与靠垫','Fitted storage':'嵌入式收纳','Room labels':'房间标签',
 'Restore saved':'恢复已保存','Export 3D (.glb)':'导出 3D (.glb)','Original furniture groups':'原有家具组',
 'Sizes in cm. Bed sizes refer to mattresses. The frames add a few centimetres.':'尺寸单位为厘米。床的尺寸指床垫，床架会多出几厘米。',
 'Based on three estate agent plans and photos, with a 2.36 m ceiling throughout. Dimensions are approximate: check on site before ordering.':
   '根据三份中介户型图和照片制作，层高统一为 2.36 米。尺寸为近似值，下单前请实地核对。',
 // Messages
 'My layout':'我的布局','Return to your previous design':'回到之前的设计','Load the advertised furniture, finishes and lighting':'载入房源中的家具、装修和光照',
 'Your layout. Use Save to keep a copy in this browser.':'你的布局。点“保存”可在此浏览器保留一份。','Show panel to swap it':'显示面板即可替换',
 'Choose a spot inside the apartment.':'请在公寓内选择位置。','Started an empty layout. Undo to restore your furniture.':'已开始空白布局。撤销可恢复家具。',
 'No clear spot nearby. Swap a piece or drag onto the floor.':'附近没有空位。请替换一件家具或拖到地面上。',
 'Place the centre inside the apartment.':'请把中心放在公寓内。','Keep the centre inside the apartment.':'请保持中心在公寓内。',
 'Saved in this browser':'已保存在此浏览器','Saved for this session only':'仅在本次会话中保存','Saved layout restored':'已恢复保存的布局',
 'That layout could not be read.':'无法读取该布局。','The graphics card reset, so HD view now uses simpler lighting.':'显卡已重置，高清视图改用简化光照。',
 'Run the graphics check':'运行图形检测',
 'The 3D view stopped again. Close the browser fully (swipe it away in the app switcher) and open the page again.':'3D 视图再次停止。请完全关闭浏览器（在多任务界面上滑关闭），然后重新打开页面。',
 'The browser started 3D graphics and stopped them at once, before the studio drew anything. Close the browser fully (swipe it away in the app switcher) and open the page again. If it still fails, try Safari or restart the phone.':
   '浏览器启动 3D 图形后立即停止了。请完全关闭浏览器（在多任务界面上滑关闭），然后重新打开页面。仍不行的话，请试试 Safari 或重启手机。'
}));
// Text with numbers in it.
const zhPatterns=[
 [/^(.+) selected$/,'已选中 $1'],[/^Loading the flat… (\d+)%$/,'正在加载公寓… $1%'],
 [/^Could not download the (.+) data\. Check the connection and reload the page\.$/,'无法下载 $1 数据。请检查网络后重新加载页面。'],[/^Rendering (\d+)%$/,'渲染中 $1%'],[/^Save (\d+) × (\d+) pixels$/,'保存 $1 × $2 像素'],
 [/^(\d+) cm clear$/,'空余 $1 厘米'],[/^(\d+) options$/,'$1 个选项'],[/^(\d+) shown$/,'显示 $1 件'],
 [/^New pieces: (.+)$/,'新家具：$1'],[/^about (£[\d,.]+)$/,'约 $1'],[/^(\d+) places$/,'$1 个座位']
];
function zhOne(t){
 const hit=zhText.get(t);if(hit!=null)return hit;
 for(const [re,to] of zhPatterns)if(re.test(t))return t.replace(re,to);
 return null;
}
// Translate a string: whole, or piece by piece around · and / (as in "5. LISABO · Kitchen").
function tr(s){
 if(!zhUI||typeof s!=='string')return s;
 const t=s.trim();if(!t||!/[A-Za-z]/.test(t))return s;
 let out=zhOne(t);
 if(out==null&&/[·\/]/.test(t)){
   let changed=false;
   out=t.split(/(\s*[·\/]\s*)/).map(p=>{const q=p.trim(),r=q&&!/^[·\/]$/.test(q)?zhOne(q):null;if(r==null)return p;changed=true;return p.replace(q,r)}).join('');
   if(!changed)out=null;
 }
 return out==null?s:s.replace(t,out);
}
if(zhUI){
 const attrs=['title','placeholder','aria-label'];
 const translate=n=>{
   if(n.nodeType===3){const v=n.nodeValue,t=tr(v);if(t!==v)n.nodeValue=t;return}
   if(n.nodeType!==1||n.nodeName==='SCRIPT'||n.nodeName==='STYLE')return;
   // An option without a value attribute uses its text as its value: keep the English.
   if(n.nodeName==='OPTION'&&!n.hasAttribute('value'))n.setAttribute('value',n.text);
   for(const a of attrs){const v=n.getAttribute(a);if(v){const t=tr(v);if(t!==v)n.setAttribute(a,t)}}
   for(const c of n.childNodes)translate(c);
 };
 try{
   document.documentElement.lang='zh-CN';document.title=tr(document.title);
   translate(document.body);
   // Text the scripts write later: messages, lists and room names.
   new MutationObserver(list=>{for(const m of list){
     if(m.type==='childList')m.addedNodes.forEach(translate);
     else translate(m.target);
   }}).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
   // Labels drawn on the plan and on idea pictures.
   const C=CanvasRenderingContext2D.prototype;
   for(const k of ['fillText','strokeText','measureText']){const f=C[k];C[k]=function(t,...a){return f.call(this,tr(t),...a)}}
 }catch(e){console.warn('Chinese interface incomplete:',e.message)}
}
// The switch: reload in the other language and keep the current layout.
try{
 $('lang').textContent=zhUI?'EN':'中文';$('lang').title=zhUI?'English':'中文界面';
 $('lang').onclick=()=>{
   try{sessionStorage.setItem('2cc.recover',JSON.stringify({state:snapshot(),raster:false}))}catch{}
   const u=new URL(location.href);u.searchParams.set('lang',zhUI?'en':'zh');location.href=u.href;
 };
}catch{}
