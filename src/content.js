import interviews from '../public/data/interviews.json';
import coordinates from '../public/data/locations.json';

export { interviews };
export const places = [
  { id:'huangyuan', name:'青海 · 湟源', title:'黄河之源绿生辉', topic:'高寒草地 · 种养循环', text:'从饲草种植、加工，到牛羊养殖与粪便还田，走近高原上的种养循环实践。', image:'huangyuan.jpg', x:17, y:56, themes:['种养循环','饲草种植'], featured:'huangyuan-10' },
  { id:'huanxian', name:'甘肃 · 环县', title:'一把牧草，连着养羊人家', topic:'饲草 · 养殖经历', text:'听耿家沟村养殖户讲述：苜蓿、燕麦草进入饲料以后，养羊发生了哪些变化。', image:'huanxian.jpg', x:32, y:72, album:'环县篇', themes:['养殖经历','饲草种植'], featured:'huanxian-18' },
  { id:'yuyang', name:'陕西 · 榆阳', title:'走进黄土丘陵的田野', topic:'农牧交错带 · 技术实践', text:'把视线放回黄河中游丘陵地区，走近田间的饲草与草牧业实践。', image:'yuyang.jpg', x:46, y:50, themes:['节水种植','饲草种植'], featured:'yuyang-21' },
  { id:'dengkou', name:'内蒙古 · 磴口', title:'河套平原上的绿色片段', topic:'河套平原 · 土地与生产', text:'从黄河岸边出发，看河套平原区的土地、饲草与生产现场。', image:'dengkou.jpg', x:59, y:69, themes:['种养循环','节水种植'], featured:'dengkou-28' },
  { id:'lankao', name:'河南 · 兰考', title:'牧歌新唱黄河岸', topic:'黄河滩区 · 粮草轮作', text:'在黄河滩区，了解轻度盐碱地粮草轮作与饲草种植的现场实践。', image:'lankao.jpg', x:72, y:44, themes:['盐碱地','粮草轮作'], featured:'lankao-1' },
  { id:'changyi', name:'山东 · 昌邑', title:'一块盐碱地，后来发生了什么？', topic:'盐碱地 · 苜蓿 · 草畜一体化', text:'跟随研究者走进田间，了解盐碱地苜蓿生产及养畜利用的真实实践。', image:'landscape.jpg', x:83, y:62, album:'昌邑篇', themes:['盐碱地','粮草轮作'], featured:'changyi-36' },
].map(p => ({...p, ...coordinates.find(c => c.id === p.id), name:p.name, location_id:p.id, transcript:interviews.filter(i=>i.location_id===p.id)}));

export const portraits = {'王国良':'wang-interview.jpg','何瑞':'he-rui.png','殷国梅':'yin-guomei.png'};
export const roles = {'王国良':'山东省农业科学院休闲农业研究所 · 研究员','何瑞':'环县现代羊产业研究院 · 副院长','殷国梅':'内蒙古自治区农牧业科学院草原研究所 · 所长','郭菊兰':'青海众汇农牧科技有限公司 · 总经理','马西青':'中国农业大学草业科学与技术学院 · 副教授','南志标':'中国工程院院士'};
export const themes = [...new Set(places.flatMap(p=>p.themes))];
export const featuredFor = p => p.transcript.find(t=>t.id===p.featured);
