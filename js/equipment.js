// Purchases follow the athlete. A club uniform and an outside outfit
// never own the equipment, and neither stores any stat bonuses.
export const SLOTS={shoe:'球鞋',knee:'護膝',wrist:'護腕'};
export const GEAR={
  dash:{slot:'shoe',name:'追風',stat:'spd',pts:2,cost:35,color:'#0789a6',ink:'#88efe7',
    need:'生涯出賽 1 場',test:p=>p.d.games>=1},
  flight:{slot:'shoe',name:'破曉',stat:'jump',pts:3,cost:85,color:'#de481c',ink:'#ffd661',
    need:'升到 Lv.4',test:(p,g)=>g.at('me').lv>=4},
  rescue:{slot:'knee',name:'魚躍',stat:'rec',pts:2,cost:30,color:'#145ac2',ink:'#6af0ee',
    need:'練習拿到任一獎牌',test:p=>Object.values(p.d.drills).some(x=>x>=1)},
  wall:{slot:'knee',name:'山脊',stat:'blk',pts:3,cost:80,color:'#432891',ink:'#dfa9ff',
    need:'街球巡迴達成 3 關',test:p=>p.stars>=3},
  ace:{slot:'wrist',name:'壓線',stat:'srv',pts:2,cost:30,color:'#057867',ink:'#ccff73',
    need:'教練信任 12',test:p=>p.d.trust>=12},
  thunder:{slot:'wrist',name:'雷鳴',stat:'pow',pts:3,cost:85,color:'#b8253f',ink:'#ffbd72',
    need:'贏下首場升級賽',test:p=>p.save.d.saga.ch>=1}
};
export function loadGear(raw){
  const have=Object.keys(GEAR).filter(k=>Array.isArray(raw?.have)&&raw.have.includes(k));
  const worn={};
  for(const slot in SLOTS){
    const key=raw?.worn?.[slot];
    if(have.includes(key)&&GEAR[key].slot===slot)worn[slot]=key;
  }
  return {have,worn};
}
export function addGear(sheet,worn){
  for(const slot in SLOTS){
    const item=GEAR[worn[slot]];
    if(item?.slot===slot)sheet[item.stat]=(sheet[item.stat]||0)+item.pts/100;
  }
  return sheet;
}
// One synchronous payment + equip. A repeat confirmation can't buy a
// second copy or debit money after another panel spent it.
export function equip(p,g,slot,key,purchase=false){
  if(!Object.hasOwn(SLOTS,slot)||p.save!==g.save)return false;
  const before=p.d.gear,balance=g.d.money,item=GEAR[key];
  if(key!==null&&item?.slot!==slot)return false;
  const next=loadGear(before);
  const buying=key!==null&&!next.have.includes(key);
  if(buying!==purchase||(next.worn[slot]??null)===key)return false;
  if(buying){
    if(!item.test(p,g)||!Number.isFinite(balance)||balance<item.cost)return false;
    next.have.push(key);
    g.d.money-=item.cost;
  }
  if(key===null)delete next.worn[slot];else next.worn[slot]=key;
  p.d.gear=next;
  try{
    if(p.save.put()!==false)return true;
  }catch{}
  p.d.gear=before;g.d.money=balance;
  return false;
}
