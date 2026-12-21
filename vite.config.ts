import {defineConfig} from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig({
  plugins:[react()],
  server:{host:'127.0.0.1',port:5173,strictPort:true,cors:false,proxy:{'/api':'http://127.0.0.1:4173','/media':'http://127.0.0.1:4173'},
  fs:{deny:['.env','.env.*','*.{crt,pem,key}','**/.git/**','**/data/**','**/media/**','**/.runtime/**','**/.venv/**','**/*.{zip,JPG,JPEG,jpg,jpeg,HEIC,heic,heif,HEIF,png,PNG,webp,WEBP}']}},
  build:{chunkSizeWarningLimit:700}
})
