import {engine,isScene,effects} from '../../../server/src/story/engine.ts'

export function startTrial(snapshot){
  const {world,current,version,nodes,life}=structuredClone(snapshot)
  return {version,nodes:new Map(nodes.map(n=>[n.id,n])),life:new Map(life),
    initial:{world,current,fired:[],changes:[]}}
}

export function trialStep(trial,before,action){
  const world=structuredClone(before.world)
  const logic=engine(world,before.current,trial.nodes,trial.life)
  if(action.kind==='advance')logic.advance(action.minutes)
  else if(action.kind==='flag')logic.apply(effects([{key:'flag.'+action.name,set:action.value}]))
  else if(action.kind==='fire'){
    const node=trial.nodes.get(action.id)
    if(!node||action.override&&!isScene(node))throw Error('Invalid scene')
    logic.fire(node,action.override===true)
  }else throw Error('Invalid step')
  logic.automatic()
  const changes=Object.entries(world.facts).filter(([k,v])=>before.world.facts[k]!==v)
    .map(([k,v])=>k+' · '+(before.world.facts[k]??'—')+' → '+v)
  return {world,current:logic.current(),fired:logic.fired,changes}
}

export function options(trial,state){
  const logic=engine(state.world,state.current,trial.nodes,trial.life)
  const choices=[],scenes=[]
  for(const node of trial.nodes.values()){
    if(isScene(node)){
      if(node.id!==state.current)scenes.push({...node,locked:!logic.ready(node)})
    }else if(logic.ready(node)&&node.def.mode!=='auto'){
      try{
        trialStep(trial,state,{kind:'fire',id:node.id})
        choices.push(node)
      }catch(err){if(err.statusCode!==409)throw err}
    }
  }
  return {choices,scenes}
}
