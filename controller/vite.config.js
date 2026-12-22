export default ({command})=>({server:{port:5173,proxy:{'/display':{target:'http://localhost:5174',ws:true}}}})
