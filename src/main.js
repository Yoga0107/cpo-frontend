import { createApp } from 'vue'
import App from './App.vue'
import { onUnauthorized } from './api/http'
import { createAppRouter } from './router'
import { clearSession } from './stores/session'
import './style.css'

const router = createAppRouter()

onUnauthorized(() => {
  clearSession()
  if (router.currentRoute.value.name !== 'login') router.replace({ name: 'login' })
})

createApp(App).use(router).mount('#app')
