import { questions } from '../data/questions'

export const QUESTIONS_TOTAL = questions.length
export const STORAGE_KEY = 'riazi-yar-nohom:v1'
export const IS_DEMO = !import.meta.env.VITE_SUPABASE_URL
