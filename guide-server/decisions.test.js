import test from 'node:test'
import assert from 'node:assert/strict'
import {isIntent,rooms} from '../walk/guide-intent.js'
import {chooseControl,decisionRequest} from './decisions.js'

const idle={room:rooms.shadow,mode:'point',frames:[]}
const choice=(name,choice,confidence=1)=>({type:'choice',name,choice,confidence})
const direct=choice('scope','direct')
const result=action=>({answers:[direct,choice('control',action)]})

test('Decisions receives only a bounded utterance and the relevant control state',()=>{
  const text='Could we go to “The First Step”?\n'+'x'.repeat(320)
  const input=decisionRequest(text,{...idle,mode:'walk',moving:true,frames:['AS11-40-5903'],cue:'reply',
    focus:'AS11-40-5903',history:['private'],accessCode:'private',route:{coordinates:[1,2]}})
  assert.equal(input.model,'gpt-6-luna')
  assert.deepEqual(JSON.parse(input.input),{
    room:'Shadow',walking:true,paused:false,autoWalk:true,floatingPhotos:true,
    lastRequestedRecording:'reply',latestVisitorTurn:text.slice(0,320)
  })
  assert.deepEqual(JSON.parse(decisionRequest('Continue',{...idle,paused:true}).input),{
    room:'Shadow',walking:false,paused:true,autoWalk:false,floatingPhotos:false,
    lastRequestedRecording:null,latestVisitorTurn:'Continue'
  })
})

test('named questions cover every room and only executable controls plus an explicit handoff',()=>{
  const {questions}=decisionRequest('Show me the team',idle)
  assert.deepEqual(questions.map(q=>q.type),['choice','choice'])
  const values=name=>questions.find(q=>q.name===name).choices.map(c=>c.value)
  assert.deepEqual(new Set(values('scope')),new Set(['direct','discuss','interpret']))
  const options=values('control')
  assert.equal(new Set(options).size,options.length)
  for(const key of Object.keys(rooms))assert.ok(options.includes('go_'+key))
  assert.ok(options.includes('other'))
  const view={...idle,frames:['AS11-40-5903'],cue:'earth'}
  for(const action of options){
    if(action==='other')continue
    assert.ok(isIntent(action),action)
    const state={...view,paused:action==='resume_walk',moving:action==='pause_walk'}
    assert.equal(chooseControl(result(action),state),action)
  }
})

test('a mentioned control, an incomplete request or an open-ended search stays with the interpreter',()=>{
  for(const value of ['discuss','interpret','unknown',false]){
    const answers=[choice('scope',value),choice('control','end_visit')]
    assert.equal(chooseControl({answers},idle),null)
  }
  for(const action of ['other','search_lunar module','show_first_steps','bring_5903','__proto__','constructor',true])
    assert.equal(chooseControl(result(action),idle),null)
})

test('both answers must clear their own confidence boundaries in either order',()=>{
  const control=choice('control','radio_off',.70),scope=choice('scope','direct',.80)
  const pick=(a,b)=>chooseControl({answers:[a,b]},idle)
  assert.equal(pick(control,scope),'radio_off')
  assert.equal(pick({...scope,confidence:.799},control),null)
  assert.equal(pick(scope,{...control,confidence:.699}),null)
  for(const confidence of [NaN,Infinity,1.001,-1,null,undefined,'1',true]){
    assert.equal(pick({...scope,confidence},control),null)
    assert.equal(pick(scope,{...control,confidence}),null)
  }
})

test('a refusal of either question, missing answers or duplicates cannot grant permission',()=>{
  const control=choice('control','go_descent')
  for(const answers of [null,{},[],[direct],[direct,control,control],[null,control],[direct,null],
    [direct,direct],[control,control],[{...direct,type:'refusal'},control],[direct,{...control,type:'refusal'}],
    [direct,{...control,type:'predicate'}],[direct,{...control,name:'another'}]])
    assert.equal(chooseControl({answers},idle),null)
  assert.equal(chooseControl(null,idle),null)
})

test('controls become ineligible when their subject disappears during a decision',()=>{
  for(const [action,needed] of [
    ['pause_walk',{moving:true}],['resume_walk',{paused:true}],
    ['dismiss_prints',{frames:['AS11-40-5903']}],['again',{cue:'earth'}]
  ]){
    const response=result(action)
    assert.equal(chooseControl(response,{...idle,...needed}),action)
    assert.equal(chooseControl(response,idle),null)
  }
})
