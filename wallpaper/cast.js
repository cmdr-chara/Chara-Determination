// The last choice on the desktop and the last values sent by the host are
// different things. Replaying a panel snapshot at startup is not a new edit.
'use strict';
window.createCast=function(settings,query) {
  const people=['chara','demons','storyfell'];
  if(settings.forms)people.push('forms');
  const styles=['natural','eclipse'];
  const valid=(list,value,otherwise)=>list.includes(value)?value:otherwise;
  const legacy=name=>name==='cinder'?'storyfell':name;
  const live=query.has('omarchy'), preview=query.has('demo')||query.has('preview');
  const key='chara.determination.cast.v1'+(live?'.omarchy.'+query.get('omarchy'):'');
  const backgroundId=id=>id==='1-abisso'?'1-abyss':id;
  const background=live?backgroundId(query.get('background'))||'0-determination':'';
  const basePerson=valid(people,settings.character,settings.dark && legacy(settings.iris)==='storyfell'?'storyfell':'chara');
  const baseStyle=valid(styles,settings.expression,settings.dark?valid(styles,settings.iris,'natural'):'natural');
  const defaults={demonshadow:settings.demonshadow!==false,blackrose:!!settings.blackrose,
    storyform:false,secondform:false};
  let saved=null;
  if(!preview) {
    try {saved=JSON.parse(window.localStorage.getItem(key));}catch(_){}
    if(live && query.has('saved')){
      try {saved=JSON.parse(query.get('saved'));}catch(_){}
    }
  }
  let character=basePerson, expression=baseStyle;
  const effects={...defaults};
  for(const name of Object.keys(effects)){
    if(typeof saved?.[name]==='boolean')effects[name]=saved[name];
  }
  if(saved && backgroundId(saved.background)===background){
    character=valid(people,saved.character,character);
    expression=valid(styles,saved.expression,expression);
  } else if(live){
    const fromBackground={'1-abyss':'eclipse','3-storyfell':'storyfell','4-facing-demons':'demons'}[background];
    if(fromBackground) {
      character=valid(people,fromBackground,'chara');
      expression=valid(styles,fromBackground,baseStyle);
    }else if(saved){character='chara';expression='natural';}
  }
  const startup=legacy(query.get('character')||query.get('iris'));
  if(query.has('demo')){character='chara';expression='natural';}
  else if(startup){
    character=valid(people,startup,'chara');
    expression=valid(styles,startup,expression);
  }else if(query.has('dark') && expression==='natural')expression='eclipse';
  if(query.has('preview') && character==='demons'){
    const shadow=query.get('shadow');
    if(shadow==='off'||shadow==='on')effects.demonshadow=shadow==='on';
  }

  const panel={character:valid(people,saved?.panel?.character,basePerson),
    demonshadow:typeof saved?.panel?.demonshadow==='boolean'?saved.panel.demonshadow:defaults.demonshadow,
    blackrose:typeof saved?.panel?.blackrose==='boolean'?saved.panel.blackrose:defaults.blackrose,
    expression:valid(styles,saved?.panel?.expression,baseStyle)};
  const seen=new Set();
  function save() {
    if(preview)return;
    const value=JSON.stringify({character,expression,...effects,panel,background});
    try {window.localStorage.setItem(key,value);} catch(_){}
    if(live) {
      try {window.webkit.messageHandlers.charaChoice.postMessage(value);} catch(_){}
    }
  }
  const profile=()=>character==='chara'?expression:character;
  function pick(person,style){
    character=valid(people,person,character);
    expression=valid(styles,style,expression);
    save();
    return profile();
  }
  function apply(props) {
    let person=character,style=expression,updated=false;
    for(const [name,list] of [['character',people],['expression',styles],['demonshadow',[true,false]],['blackrose',[true,false]]]){
      let value=props[name]?.value;
      if(name==='demonshadow'||name==='blackrose'){
        if(value==='true'||value===1)value=true;
        if(value==='false'||value===0)value=false;
      }
      if(!list.includes(value)) continue;
      const first=!seen.has(name);
      seen.add(name);
      // A fresh start can deliver the full panel, including unchanged defaults.
      // Compare against the last panel value, not the last click.
      if(value===panel[name] && (first || Object.keys(props).length>1))continue;
      panel[name]=value; updated=true;
      if(name==='character')person=value;
      else if(name==='expression')style=value;
      else effects[name]=value;
    }
    return updated?pick(person,style):profile();
  }
  // Drop unavailable selections and keep each valid choice when upgrading.
  if(live || (saved && (!people.includes(saved.character) || !styles.includes(saved.expression) ||
      (saved.panel && (!people.includes(saved.panel.character) || !styles.includes(saved.panel.expression))) ||
      Object.keys(saved).some(key=>!['character','expression',...Object.keys(effects),'panel','background'].includes(key)))))save();
  return {profile,pick,apply,
    active:name=>effects[name]===true,
    toggle:name=>{
      if(!Object.prototype.hasOwnProperty.call(effects,name))return;
      effects[name]=!effects[name];save();
    },
    unavailable:()=>{
      if(people[people.length-1]==='forms')people.pop();
      if(character==='forms')pick('chara');
    },
    next:()=>pick(people[(people.indexOf(character)+1)%people.length]),
    toggleExpression:()=>character==='chara'?pick(character,styles[(styles.indexOf(expression)+1)%styles.length]):profile()
  };
};
