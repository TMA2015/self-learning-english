import {formativeCatalog,formativeLesson,formativeUnit} from './speaking-formative-r31';
import {pronunciationFormativeCatalog,pronunciationFormativeLesson} from './pronunciation-formative-r1';
// Common read-only catalog and navigation seam for zero-weight lesson entries.
export function formativePracticeCatalog(version?:string){return [...formativeCatalog(version),...pronunciationFormativeCatalog(version)]}
export function isFormativePractice(id:string,version?:string){return !!(formativeLesson(id,version)||pronunciationFormativeLesson(id,version))}
export function formativePracticeUnit(id:string,version?:string){return formativeUnit(id,version)??pronunciationFormativeLesson(id,version)?.unit}
