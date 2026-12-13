import {randomUUID,createHash,timingSafeEqual} from 'node:crypto'
const seed={name:'Aqua Books',phone:'',address:'',email:'',rev:'0',cats:['Văn học','Kỹ năng','Kinh doanh','Thiếu nhi','Đời sống'],books:[
 ['Mùa hè bên vịnh','An Lam',0,125000,20],['Chậm một nhịp','Mai Hạ',4,98000,15],['Tư duy tinh gọn','Minh Khôi',2,165000,25],['Cá voi đi tìm trăng','Hải Anh',3,89000,10],['Vườn nhỏ ban mai','Thanh An',4,109000,0],['Nghệ thuật lắng nghe','Hà Linh',1,139000,0],['Phía sau đồi gió','Bình Minh',0,115000,0],['Thói quen đọc sách','Hồng Vân',1,99000,0]
].map(([title,author,c,price,sale],i)=>({id:'demo'+i,title,author,cat:['Văn học','Kỹ năng','Kinh doanh','Thiếu nhi','Đời sống'][c],price,sale,desc:'Sách minh họa cho cửa hàng. Thay bằng sản phẩm thật trước khi mở bán.',img:''}))}
const hash=v=>createHash('sha256').update(v).digest()
const ok=(v,m='Thông tin chưa hợp lệ')=>{if(!v)throw new TypeErrorUser(m)}
class TypeErrorUser extends Error{}
const str=(s,n=150,min=0)=>{ok(typeof s==='string'&&s.trim().length>=min&&s.length<=n);return s.trim()}
export async function handle(req,db){
 const reply=(x,s=200)=>Response.json(x,{status:s,headers:{'Cache-Control':'private, no-store'}})
 const read=k=>db.getWithMetadata(k,{type:'json'})
 const put=async(k,v,r)=>ok((await db.setJSON(k,v,r?{onlyIfMatch:r.etag}:{onlyIfNew:true})).modified,'Dữ liệu đã thay đổi. Vui lòng tải lại.')
 try{
 const url=new URL(req.url),act=url.searchParams.get('a')||'catalog'
 const key=process.env.ADMIN_PASSWORD||''
 if(!['catalog','order','cover'].includes(act)&&(!key||!timingSafeEqual(hash(req.headers.get('authorization')||''),hash('Bearer '+Buffer.from(key).toString('base64')))))return reply({error:'Sai mật khẩu hoặc chưa cấu hình ADMIN_PASSWORD'},401)
 if(act==='auth')return reply({ok:true})
 if(act==='cover'){
 const id=url.searchParams.get('id');ok(/^[a-f0-9]{64}$/.test(id))
 const r=await read('img/'+id);ok(r)
 return new Response(Buffer.from(r.data,'base64'),{headers:{'Content-Type':'image/jpeg','Cache-Control':'public,max-age=31536000,immutable'}})}
 if(act==='orders'){
 const {blobs}=await db.list({prefix:'order/'})
 const rows=[]
 for(let i=0;i<blobs.length;i+=15)rows.push(...await Promise.all(blobs.slice(i,i+15).map(async b=>(await read(b.key)).data)))
 return reply(rows.sort((a,b)=>b.at.localeCompare(a.at)))}
 const r=await read('catalog'),c=r?.data||seed
 if(act==='catalog')return reply(url.searchParams.get('rev')===c.rev?{same:true}:c)
 ok(req.method==='POST'&&req.headers.get('content-type')?.startsWith('application/json'))
 const x=await req.json()
 if(act==='save'){
 ok(x.rev===c.rev,'Danh mục đã thay đổi. Tải lại trang trước khi sửa.')
 const cats=x.cats.map(v=>str(v,60,1));ok(new Set(cats).size===cats.length&&cats.length>0,'Cần ít nhất một danh mục và không được trùng tên.')
 const books=[]
 for(const b of x.books){
 let img=b.img||''
 if(img.startsWith('data:image/jpeg;base64,')){
 const raw=img.split(',')[1];ok(raw.length<900000&&raw.startsWith('/9j/'),'Ảnh không hợp lệ hoặc quá lớn')
 img=hash(raw).toString('hex');await db.setJSON('img/'+img,raw,{onlyIfNew:true})}
 ok(!img||/^[a-f0-9]{64}$/.test(img))
 ok(/^[a-zA-Z0-9-]{1,50}$/.test(b.id)&&cats.includes(b.cat)&&Number.isInteger(b.price)&&b.price>0&&b.price<=1e9&&Number.isInteger(b.sale)&&b.sale>=0&&b.sale<100,'Kiểm tra giá, danh mục và % giảm.')
 books.push({id:b.id,title:str(b.title,160,1),author:str(b.author),cat:b.cat,price:b.price,sale:b.sale,desc:str(b.desc,3000),img})}
 ok(new Set(books.map(b=>b.id)).size===books.length)
 const next={rev:randomUUID(),name:str(x.name,80,1),phone:str(x.phone,40),address:str(x.address,300),email:str(x.email),cats,books}
 await put('catalog',next,r);return reply(next)}
 if(act==='order'){
 ok(!c.books.some(b=>b.id.startsWith('demo')),'Cửa hàng đang trưng bày sách mẫu. Admin cần xóa mẫu trước khi nhận đơn.')
 ok(/^[0-9a-f-]{36}$/.test(x.id))
 const k='order/'+x.id,old=await read(k)
 if(old)return reply({duplicate:true})
 ok(x.rev===c.rev,'Giá hoặc kho sách vừa thay đổi. Hãy kiểm tra lại giỏ hàng.')
 ok(x.items.length&&x.items.length<=100)
 const items=x.items.map(({id,qty})=>{
 const b=c.books.find(b=>b.id===id);ok(b&&Number.isInteger(qty)&&qty>0&&qty<=99)
 return {id,title:b.title,qty,price:b.price,sale:b.sale,unit:Math.round(b.price*(100-b.sale)/100)}})
 const phone=str(x.phone,22,8);ok(/^[+0-9 .()-]+$/.test(phone)&&phone.replace(/\D/g,'').length>=8,'Kiểm tra số điện thoại')
 const row={id:x.id,at:new Date().toISOString(),name:str(x.name,100,1),address:str(x.address,400,5),phone,items,total:items.reduce((n,i)=>n+i.unit*i.qty,0),shop:c.name,contact:[c.address,c.phone,c.email].filter(Boolean).join(' • '),status:'pending'}
 await put(k,row);return reply({code:row.id.slice(0,8).toUpperCase(),total:row.total})}
 if(act==='status'){
 ok(/^[0-9a-f-]{36}$/.test(x.id)&&['paid','cancel'].includes(x.status))
 const k='order/'+x.id,o=await read(k);ok(o?.data.status==='pending','Đơn đã xử lý')
 const v={...o.data,status:x.status,closed:new Date().toISOString()}
 await put(k,v,o);return reply(v)}
 return reply({error:'Không tìm thấy'},404)
 }catch(e){if(e instanceof TypeErrorUser)return reply({error:e.message},400);console.error(e.name);return reply({error:'Không xử lý được. Kiểm tra kết nối và dữ liệu.'},500)}
}
