import { createServer } from 'vite'
import { renderToStaticMarkup } from 'react-dom/server'
import React from 'react'
import { MemoryRouter } from 'react-router-dom'
const server = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'error' })
const { Lab } = await server.ssrLoadModule('/src/pages/Lab.tsx')
const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(Lab)))
console.log('len', html.length)
for (const k of ['کارتابل تبدیل‌ها','تایم‌لاین شکل','چالش ساخت','جدول داده','ساخت گام‌به‌گام']) console.log(k, html.includes(k))
await server.close()
