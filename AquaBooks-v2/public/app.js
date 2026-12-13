'use strict'
const $=s=>document.querySelector(s),root=$('#root'),modal=$('dialog'),admin=['/admin','/admin/','/admin.html'].includes(location.pathname)
const e=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const money=n=>n.toLocaleString('vi-VN')+' ₫',unit=b=>Math.round(b.price*(100-b.sale)/100)
const clean=v=>v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d')
const day=t=>new Date(new Date(t).getTime()+25200000).toISOString().slice(0,10)
const time=t=>new Date(t).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour12:false})
let c,token='',tab=0,filter='',query='',sort='',orders=[],date=day(Date.now()),timer,cart=JSON.parse(localStorage.getItem('aquaCart')||'{}'),receipt,checkoutId,customer={},dirty=false
const btn=(text,op,cls='',id='')=>'<button type="button" class="'+cls+'" data-op="'+op+'" data-id="'+e(id)+'">'+text+'</button>'
const input=(k,l,v='',attr='')=>'<label>'+l+'<input name="'+k+'" value="'+e(v)+'" '+attr+'></label>'
function alertMsg(s){const a=modal.open?$('.error'):$('#toast');a.textContent=s;clearTimeout(timer);timer=setTimeout(()=>a.textContent='',5200)}
async function api(act='catalog',data){
 const r=await fetch('/.netlify/functions/shop?a='+act,{method:data?'POST':'GET',cache:'no-store',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:data?JSON.stringify(data):undefined})
 const v=await r.json();if(!r.ok)throw Error(v.error||'Vui lòng thử lại');return v
}
function pop(html){modal.innerHTML=btn('×','close','light close')+html+'<div class="error" role="alert"></div>';if(!modal.open)modal.showModal();modal.scrollTop=0}
function cover(b){return '<div class="cover" style="background:'+['#12798b','#cc6248','#214467','#695ca2','#40835f','#a85362'][c.books.indexOf(b)%6]+'">'+(b.img?'<img alt="Bìa sách" src="/.netlify/functions/shop?a=cover&id='+b.img+'">':'<div class="art"><b>'+e(b.title)+'</b><span>'+e(b.author)+'</span><i class="sun"></i></div>')+'</div>'}
const price=b=>'<div class="price">'+money(unit(b))+(b.sale?' <del>'+money(b.price)+'</del>':'')+'</div>'
const get=id=>c.books.find(b=>b.id===id),count=()=>Object.values(cart).reduce((a,b)=>a+b,0)
function updateCart(){
 for(const k in cart)if(!get(k)||cart[k]<1)delete cart[k]
 localStorage.setItem('aquaCart',JSON.stringify(cart));if($('#num'))$('#num').textContent=count()
}
function storefront(){
 updateCart();document.title=c.name
 const hot=c.books.filter(b=>b.sale),display=(hot.length>=2?hot:c.books).slice(0,2)
 root.innerHTML='<header><div class="bar"><a href="/" class="brand">'+e(c.name)+'</a><input type="search" id="search" aria-label="Tìm sách" placeholder="Tìm sách, tác giả, danh mục…" value="'+e(query)+'">'+btn('Giỏ hàng · <span id="num">'+count()+'</span>','cart')+'</div><nav></nav></header><main><div id="hero"></div><div class="between heading"><h2 id="heading"></h2><select id="sort" aria-label="Sắp xếp"><option value="">Mới nhất</option><option value="asc">Giá tăng dần</option><option value="desc">Giá giảm dần</option></select></div><div class="grid"></div></main><footer><div class="brand">'+e(c.name)+'</div><p>'+[c.address,c.phone,c.email].filter(Boolean).map(e).join(' • ')+'</p><a href="/admin.html" class="muted">Quản trị cửa hàng</a></footer>'
 $('#hero').innerHTML='<div class="hero"><small>✦ &nbsp; '+(hot.length?'GIẢM ĐẾN '+Math.max(...hot.map(b=>b.sale))+'%':'TỦ SÁCH HÔM NAY')+'</small><h1>Mở sách ra,<br>chạm biển lớn.</h1>'+btn(hot.length?'Xem sách sale ↗':'Khám phá ↓',hot.length?'sale':'browse')+'<div class="display">'+display.map(cover).join('')+'</div></div>'+(c.books.some(b=>b.id.startsWith('demo'))?'<p class="note">Sách và giá minh họa • Chưa nhận đơn</p>':'')
 $('#search').oninput=a=>{query=a.target.value;products()};$('#sort').value=sort;$('#sort').onchange=a=>{sort=a.target.value;products()};products()
}
function products(){
 $('nav').innerHTML=['Tất cả','Sale %',...c.cats].map((v,i)=>btn(e(v),'filter',(filter===['','*',...c.cats][i]?'on ':i===1?'red':''),i)).join('')
 let list=c.books.filter(b=>(!filter||(filter==='*'?b.sale:b.cat===filter))&&clean([b.title,b.author,b.cat].join(' ')).includes(clean(query.trim())))
 if(sort)list.sort((a,b)=>(unit(a)-unit(b))*(sort==='asc'?1:-1))
 $('#hero').hidden=!!(query||filter)
 $('#heading').textContent=(filter==='*'?'Đang giảm giá':filter||'Tất cả sách')+' ('+list.length+')'
 $('.grid').innerHTML=list.map(b=>'<div class="card"><div class="stage" data-op="view" data-id="'+b.id+'">'+cover(b)+(b.sale?'<span class="badge">−'+b.sale+'%</span>':'')+'</div>'+btn(e(b.title),'view','title',b.id)+'<div class="muted">'+e(b.author||b.cat)+'</div>'+price(b)+btn('+ Thêm vào giỏ','add','light',b.id)+'</div>').join('')||'<div class="empty">Chưa có sách phù hợp.</div>'
}
function confirmed(o){
 pop('<div style="text-align:center;padding:28px 4px 12px"><div style="font-size:36px;color:#06796d">✓</div><h2>Đặt hàng thành công</h2><p class="muted">Mã đơn #'+e(o.code)+'</p><div style="background:#dcf7f5;border-radius:14px;padding:22px">Số tiền phải trả khi nhận hàng<div style="font-weight:800;font-size:32px;color:#00697a">'+money(o.total)+'</div></div><p>Tiền sách đã áp dụng giảm giá, chưa gồm phí giao hàng.</p>'+btn('Tiếp tục mua sách','close')+'</div>')
}
function basket(){
 const rows=Object.entries(cart).map(([k,q])=>({b:get(k),q})).filter(o=>o.b)
 const total=money(rows.reduce((n,o)=>n+unit(o.b)*o.q,0))
 pop('<h2>Giỏ hàng</h2>'+(rows.length?rows.map(({b,q})=>'<div class="row line">'+cover(b)+'<div class="grow">'+e(b.title)+'<br>'+money(unit(b)*q)+'</div>'+btn('−','minus','light',b.id)+q+btn('+','plus','light',b.id)+'</div>').join('')+'<h3>Số tiền phải trả · '+total+'</h3><small>Chưa gồm phí vận chuyển. Thanh toán khi nhận hàng.</small><form id="checkout">'+input('name','Người nhận',customer.name,'required autocomplete="name"')+input('phone','Điện thoại',customer.phone,'required type="tel" minlength="8"')+input('address','Địa chỉ giao hàng',customer.address,'required minlength="5" autocomplete="street-address"')+'<button style="width:100%">Đặt hàng · '+total+'</button></form>':'<p>Giỏ hàng đang trống.</p>'))
}
const labels={pending:'Chờ thu',paid:'Đã thu',cancel:'Đã hủy'},code=o=>o.id.slice(0,8).toUpperCase()
function invoice(o){
 if(!admin||!token||!o)return
 receipt=o
 const content='<div class="receipt"><b>'+e(o.shop)+'</b><br>'+e(o.contact)+'<h2>HÓA ĐƠN BÁN SÁCH</h2><b>#'+code(o)+' · '+labels[o.status]+'</b><br>Đặt lúc '+time(o.at)+(o.closed?'<br>'+labels[o.status]+' lúc '+time(o.closed):'')+'<p>'+e(o.name)+' · '+e(o.phone)+'<br>'+e(o.address)+'</p><table><tr><th>Sách</th><th>SL</th><th>Đơn giá</th><th>Thành tiền</th></tr>'+o.items.map(i=>'<tr><td>'+e(i.title)+(i.sale?'<br><del>'+money(i.price)+'</del> −'+i.sale+'%':'')+'</td><td>'+i.qty+'</td><td>'+money(i.unit)+'</td><td>'+money(i.qty*i.unit)+'</td></tr>').join('')+'</table><h3>Tổng tiền sách · '+money(o.total)+'</h3><p class="muted">Đơn vị VND • Giờ Việt Nam • Chưa gồm vận chuyển<br>Phiếu nội bộ, không thay thế hóa đơn điện tử thuế.</p></div>'
 pop(content+btn('In / Lưu PDF','print')+(admin&&o.status==='pending'?btn('Đã thu tiền','paid','light',o.id)+btn('Hủy đơn','cancel','red',o.id):''))
}
function login(){root.innerHTML='<main style="max-width:460px;padding-top:10vh"><div class="box"><a class="brand" href="/">Aqua Books</a><h2>Đăng nhập quản trị</h2><form id="login">'+input('pw','Mật khẩu','','type="password" required autocomplete="current-password"')+'<button>Đăng nhập</button></form></div><a href="/">← Về cửa hàng</a></main>'}
function panel(){
 root.innerHTML='<header><div class="bar"><a class="brand" href="/"> '+e(c.name)+'</a><div class="row"><a href="/" target="_blank">Xem cửa hàng ↗</a>'+btn('Đăng xuất','logout','light')+'</div></div><nav>'+['Sách & Sale','Danh mục','Đơn hàng','Tổng kết ngày','Liên hệ'].map((s,i)=>btn(s,'tab',i===tab?'on':'',i)).join('')+'</nav></header><main id="panel"></main>'
 const area=$('#panel')
 if(!tab)area.innerHTML='<div class="between heading"><h2>Quản lý sách</h2>'+btn('+ Thêm sách','edit')+'</div>'+(c.books.some(b=>b.id.startsWith('demo'))?'<p class="note">Thêm sách thật rồi xóa sách mẫu để mở đặt hàng. '+btn('Xóa toàn bộ mẫu','clear','red')+'</p>':'')+'<div class="box">'+c.books.map(b=>'<div class="row line">'+cover(b)+'<div class="grow"><b>'+e(b.title)+'</b> · '+e(b.cat)+(b.sale?' · Giảm '+b.sale+'%':'')+price(b)+'</div>'+btn('Sửa','edit','light',b.id)+btn('Xóa','delete','red',b.id)+'</div>').join('')+'</div>'
 if(tab===1)area.innerHTML='<div class="box"><h2>Danh mục trên thanh menu</h2><form id="category" class="row"><input class="grow" name="cat" placeholder="Tên danh mục" required maxlength="60"><button>Thêm</button></form>'+c.cats.map((s,i)=>'<div class="row line"><b class="grow">'+e(s)+'</b>'+btn('Đổi tên','rename','light',i)+btn('Xóa','drop','red',i)+'</div>').join('')+'</div>'
 if(tab===4)area.innerHTML='<form id="shop" class="box"><h2>Thông tin công khai</h2>'+input('name','Tên nhà sách',c.name,'required')+input('address','Địa chỉ cửa hàng',c.address)+input('phone','Điện thoại',c.phone)+input('email','Email',c.email,'type="email"')+'<button>Lưu</button></form>'
 if(tab===2||tab===3)report()
}
function edit(b={}){
 pop('<h2>'+(b.id?'Sửa sách':'Thêm sách')+'</h2><form id="book" data-id="'+(b.id||'')+'">'+input('title','Tên sách',b.title,'required maxlength="160"')+input('author','Tác giả',b.author)+'<label>Danh mục <select name="cat">'+c.cats.map(v=>'<option '+(b.cat===v?'selected':'')+'>'+e(v)+'</option>').join('')+'</select></label><div class="two">'+input('price','Giá gốc (đ)',b.price,'required type="number" min="1" max="1000000000"')+input('sale','Sale (%) · 0 để tắt',b.sale||0,'required type="number" min="0" max="99"')+'</div><label>Mô tả<textarea name="desc" maxlength="3000">'+e(b.desc)+'</textarea></label><label>Ảnh bìa<input id="image" type="file" accept="image/*"></label><div id="prev">'+(b.img?cover(b):'')+'</div><button>Lưu</button></form>')
 $('#image').onchange=()=>{const f=$('#image').files[0];if(f)$('#prev').innerHTML='<img alt="Bìa" width="90" src="'+URL.createObjectURL(f)+'">'}
}
async function resize(f){
 const src=await createImageBitmap(f),canvas=document.createElement('canvas'),k=Math.min(1,860/Math.max(src.width,src.height))
 canvas.width=src.width*k;canvas.height=src.height*k;const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(src,0,0,canvas.width,canvas.height);src.close();return canvas.toDataURL('image/jpeg',.82)
}
function report(){
 const sales=orders.filter(o=>o.status==='paid'&&day(o.closed)===date)
 const created=orders.filter(o=>day(o.at)===date),pending=created.filter(o=>o.status==='pending')
 const lines=new Map()
 for(const o of sales)for(const i of o.items){let k=i.id+i.title;let row=lines.get(k)||{name:i.title,q:0,value:0};row.q+=i.qty;row.value+=i.qty*i.unit;lines.set(k,row)}
 const sums=[...lines.values()]
 const list=tab===2?orders:sales
 $('#panel').innerHTML='<div class="between heading"><h2>'+(tab===2?'Đơn hàng ('+orders.length+')':'Tổng kết ngày')+'</h2><div class="row">'+(tab===3?'<input type="date" id="date" value="'+date+'">'+btn('In báo cáo','summary','light'):'')+btn('Làm mới','refresh')+'</div></div>'+
 (tab===3?'<div id="summary" class="box"><h3>Ngày '+date.split('-').reverse().join('/')+' · Giờ Việt Nam</h3><div class="stats"><div>Thực thu<b>'+money(sales.reduce((s,o)=>s+o.total,0))+'</b></div><div>Đơn đã thu<b>'+sales.length+'</b></div><div>Sách bán được<b>'+sums.reduce((s,r)=>s+r.q,0)+' cuốn</b></div></div><p>Đơn đặt trong ngày: '+created.length+' · Còn chờ thu: '+pending.length+' ('+money(pending.reduce((s,o)=>s+o.total,0))+') · Đã hủy: '+created.filter(o=>o.status==='cancel').length+'</p><p class="muted">Doanh thu và sách bán tính theo thời điểm bấm Đã thu tiền, kể cả đơn đặt ngày trước.</p><table><tr><th>Sách đã thu tiền</th><th>Số lượng</th><th>Thực thu</th></tr>'+sums.map(r=>'<tr><td>'+e(r.name)+'</td><td>'+r.q+'</td><td>'+money(r.value)+'</td></tr>').join('')+'</table></div>':'')+
 '<div class="box">'+(list.map(o=>'<div class="row line"><div class="grow"><b>#'+code(o)+' · '+e(o.name)+'</b><br>'+time(tab===2?o.at:o.closed)+' · '+labels[o.status]+'</div><b>'+money(o.total)+'</b>'+btn('Hóa đơn','receipt','light',o.id)+'</div>').join('')||'Chưa có đơn phù hợp.')+'</div>'
 if($('#date'))$('#date').onchange=a=>{if(a.target.value){date=a.target.value;report()}}
}
async function save(x){
 c=await api('save',{...c,...x});modal.close();panel();alertMsg('Đã lưu lên cửa hàng')
}
async function refresh(){orders=await api('orders');panel()}
document.addEventListener('submit',async ev=>{
 ev.preventDefault();const f=ev.target,x=Object.fromEntries(new FormData(f)),b=f.querySelector('button');if(b.disabled)return;b.disabled=true
 try{
 switch(f.id){
 case 'login':token=btoa(Array.from(new TextEncoder().encode(x.pw),i=>String.fromCharCode(i)).join(''));await api('auth');c=await api();panel();break
 case 'shop':await save(x);break
 case 'category':await save({cats:[...c.cats,x.cat.trim()]});break
 case 'book':{
 const old=get(f.dataset.id),file=$('#image').files[0]
 const book={...x,id:old?.id||crypto.randomUUID(),img:file?await resize(file):old?.img||'',price:+x.price,sale:+x.sale}
 await save({books:old?c.books.map(v=>v===old?book:v):[book,...c.books]});break}
 case 'checkout':{
 customer=x;checkoutId??=crypto.randomUUID()
 const o=await api('order',{...x,rev:c.rev,id:checkoutId,items:Object.entries(cart).map(([id,qty])=>({id,qty}))})
 cart={};customer={};checkoutId=null;updateCart();if(o.duplicate)pop('<h2>Đã nhận đơn trước đó</h2>');else confirmed(o);break}
 }
 }catch(err){alertMsg(err.message)}finally{b.disabled=false}
})
document.addEventListener('click',async ev=>{
 const b=ev.target.closest('[data-op]');if(!b||b.disabled)return
 const {op,id}=b.dataset
 if(['receipt','paid','cancel','print','summary'].includes(op)&&(!admin||!token))return
 b.disabled=true
 try{
 switch(op){
 case 'close':modal.close();break
 case 'filter':case 'sale':filter=op==='sale'?'*':['','*',...c.cats][+id];query='';$('#search').value='';products();break
 case 'browse':$('#heading').scrollIntoView({behavior:'smooth'});break
 case 'view':{const v=get(id);pop('<h2>'+e(v.title)+'</h2>'+cover(v)+'<b>'+e(v.author)+'</b> · '+e(v.cat)+'<p style="white-space:pre-wrap">'+e(v.desc)+'</p>'+price(v)+btn('+ Thêm vào giỏ','add','',id));break}
 case 'add':case 'minus':case 'plus':
 if($('#checkout'))customer=Object.fromEntries(new FormData($('#checkout')))
 cart[id]=Math.min(99,(cart[id]||0)+(op==='minus'?-1:1));checkoutId=null;updateCart()
 if(op==='add'){modal.close();alertMsg('Đã thêm vào giỏ hàng')}else basket();break
 case 'cart':basket();break
 case 'logout':location.reload();break
 case 'tab':tab=+id;if(tab===2||tab===3)await refresh();else panel();break
 case 'edit':edit(get(id));break
 case 'clear':if(confirm('Xóa các sách mẫu để mở đặt hàng?'))await save({books:c.books.filter(v=>!v.id.startsWith('demo'))});break
 case 'delete':if(confirm('Xóa sách này khỏi cửa hàng?'))await save({books:c.books.filter(v=>v.id!==id)});break
 case 'rename':{const old=c.cats[id],name=prompt('Tên mới',old)?.trim();if(name)await save({cats:c.cats.map(v=>v===old?name:v),books:c.books.map(v=>v.cat===old?{...v,cat:name}:v)});break}
 case 'drop':if(c.books.some(v=>v.cat===c.cats[id]))throw Error('Hãy chuyển sách sang mục khác trước.');if(confirm('Xóa danh mục?'))await save({cats:c.cats.filter((_,i)=>i!==+id)});break
 case 'refresh':await refresh();break
 case 'receipt':invoice(orders.find(v=>v.id===id));break
 case 'paid':case 'cancel':if(confirm(op==='paid'?'Xác nhận đã nhận đủ '+money(receipt.total)+'? Thao tác không thể hoàn tác.':'Xác nhận hủy đơn này?')){await api('status',{id,status:op});modal.close();await refresh()}break
 case 'print':case 'summary':{
 const open=modal.open;$('#print').innerHTML=$(op==='print'?'.receipt':'#summary').outerHTML
 if(open)modal.close();window.print();if(open)invoice(receipt);break}
 }
 }catch(err){alertMsg(err.message)}finally{b.disabled=false}
})
async function sync(){
 if(document.hidden||modal.open)return
 try{
 const next=await api('catalog'+(c?'&rev='+encodeURIComponent(c.rev):''))
 if(!next.same&&!modal.open){c=next;if(!c.cats.includes(filter)&&filter!=='*')filter='';storefront()}
 }catch{if(!c)root.textContent='Không kết nối được máy chủ. Vui lòng chạy npm start hoặc mở trang đã triển khai.'}
}
if(admin)login();else{sync();setInterval(sync,15000);window.addEventListener('focus',sync)}
