const items=[
['Houba','Pružná houba přidá sílu odrazu.','#ba68fb','<path fill="#ffe5ab" d="M37 46L32 80Q50 93 68 80L63 46Z"/><path d="M8 52C8 2 92 2 92 52Q91 65 50 61Q7 65 8 52Z"/><g fill="#fbe4ff" stroke="none"><circle cx="34" cy="33" r="10"/><circle cx="68" cy="41" r="7"/><circle cx="56" cy="22" r="4"/></g>'],
['Vrtule','Vrtule táhne Mima dopředu.','#ff8854','<path d="M49 51C-28 25 30 -28 50 50C131 74 66 132 49 51Z"/><path fill="#ffb057" d="M50 49C74 -29 131 33 49 51C18 131 -26 70 50 49Z"/><circle cx="50" cy="50" r="14" fill="#ffe473"/>'],
['Balón','Balón zpomalí pád.','#ff5574','<path fill="none" d="M50 69Q35 81 53 94"/><path d="M45 67C-9 24 42 -10 70 14Q96 39 55 67L60 74H40Z"/><ellipse cx="37" cy="29" rx="7" ry="12" fill="#ffcad9" stroke="none"/>'],
['Křídla','Křídla prodlouží dolet.','#edfaff','<path d="M12 63Q15 35 89 14Q90 34 71 43L84 41Q80 57 59 63L71 65Q61 86 31 82Q10 80 12 63Z"/><path d="M26 63L61 43M31 72L49 64" stroke="#77bad9"/>'],
['Kámen','Kámen přidá váhu. Kdy se hodí kratší skok?','#90a5bf','<path d="M8 64L24 30L53 16L78 25L93 62L69 81L31 83Z"/><path fill="#c6d9e3" stroke="none" d="M14 60L27 32L54 19L72 26L56 45L33 47Z"/><path stroke="none" fill="#627899" d="M35 79L62 62L76 30L90 61L67 78Z"/>'],
['Rosa','Rosa zvětší houbu, balón i vrtuli. Samotná jen šplouchá.','#33ccff','<path d="M50 7Q109 77 55 88Q-10 89 50 7Z"/><path fill="none" stroke="#dcffff" stroke-width="9" d="M40 43Q29 57 35 66"/>']
]
function icon(i,x=0,y=0,s=100){
 return '<g transform="translate('+x+' '+y+') scale('+s/100+')" stroke="#233f58" stroke-width="5" stroke-linejoin="round" stroke-linecap="round" fill="'+items[i][2]+'">'+items[i][3]+'</g>'
}
const levels=[[0.68,105],[0.83,205],[0.46,207],[0.49,26],[0.57,152],[0.89,128]]
function flight(parts,t){
 const [spring,fan,balloon,wing,rock,dew]=items.map((_,i)=>+parts.includes(i))
 const boost=1+.38*dew,mass=1+.28*rock
 const speed=(207+fan*144*boost+74*wing)/mass
 const lift=(297+spring*163*boost+wing*22)/mass
 const gravity=735*mass/(1+balloon*.57*boost+wing*.17)
 return [speed*t,lift*t-gravity*t*t/2]
}
function simulate(parts,target,cargo=false){
 const points=[]
 let best=Infinity,near
 for(let i=0;i<800;i++){
 let t=i/240,[x,y]=flight(parts,t)
 let d=Math.hypot(x-(target[0]-.18)*700,y-target[1])
 points.push([x,y])
 if(d<best){best=d;near=[x,y]}
 if(d<36)return cargo&&!parts.includes(4)?{points,hit:false,hint:'Jablko je na dosah! Přibal ještě kámen.'}:{points,hit:true}
 if(y< -76||x>620)break
 }
 let dx=near[0]-(target[0]-.18)*700,dy=near[1]-target[1]
 let hint=cargo&&!parts.includes(4)?'Na tuhle cestu přibal kámen.':dy>34?'Moc vysoko! Zkus ubrat vztlak nebo přidat zátěž.':dx< -40?'Krátký let! Co by Mima posunulo dál?':'Chybí výška! Co Mima víc odrazí?'
 return {points,hit:false,hint}
}
