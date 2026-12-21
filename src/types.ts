export const modules = ['galaxy','museum','map','cinema','book','secrets','games','future'] as const
export type ModuleId = typeof modules[number]
export const scenes=['noon','duet','pulse','gaze','rain','house','mission','letter','hug','next','stars'] as const
export const voiceKeys=['noon','duet','pulse','rain','hug','next'] as const
export type Scene=typeof scenes[number]
export type Page = ModuleId | 'intro' | 'home' | 'final' | 'admin' | 'gift' | 'chapter' | 'news' | Scene
export type Photo = {id:string,src:string,thumb:string,full:string,width:number,height:number,date?:string,caption?:string,voice?:string,news?:boolean}
export type Video = {id:string,src:string,poster:string,duration:number}
export type Place = {id:string,name:string,lat:number,lng:number,description:string,date?:string,photoIds:string[],future:boolean}
export type Dream = {id:string,title:string,kind:'dream'|'trip'|'project'}
export type Letter = {id:string,title:string,text:string,date:string}
export type Quiz = {question:string,answers:string[],correct:number}
export type Secret = {title:string,text:string,date?:string,photoId?:string}
export type Config = {
 names:[string,string], intro:string, final:string, ending:string, music:string,
 dedication?:{text:string,voice:string},
 chapter:{voices:Record<typeof voiceKeys[number],string>,reward:string,photoId:string},
 edits:Record<string,{date?:string,caption?:string,voice?:string,hidden?:boolean,order?:number}>,
 places:Place[],quiz:Quiz[],secrets:Secret[],puzzleId:string,
 dreams:Dream[], letters:Letter[], events:{title:string,date:string}[],
 poems:string[], episodes:string[], chapters:string[], labels:Record<ModuleId,string>
}
export type Progress = {visited:ModuleId[],stars:string[],fragments:string[],won:string[],secrets:number[],dreams:string[],capsules:Letter[],wishes:Dream[],caseOpen?:boolean, clues?:string[],solved?:boolean,explored?:Scene[]}
export type ModuleProps = {
 photos:Photo[], openPhoto:(photo:Photo)=>void, sound:(n?:number)=>void, light:boolean,reduced:boolean,
 config:Config,progress:Progress,updateProgress:(p:Partial<Progress>)=>void,go:(id:Page)=>void,volume:number
}
