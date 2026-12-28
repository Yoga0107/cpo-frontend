import { createRouter, createWebHistory } from 'vue-router'
import { ensureSession, session } from '../stores/session'
import LoginView from '../views/LoginView.vue'
import ModuleReviewView from '../views/ModuleReviewView.vue'

export function createAppRouter(history = createWebHistory()) {
  const router = createRouter({
    history,
    routes: [
      { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
      { path: '/', name: 'modules', component: ModuleReviewView, meta: { requiresAuth: true } },
      { path: '/:rest(.*)*', redirect: '/' },
    ],
  })

  router.beforeEach(async (to) => {
    await ensureSession()
    const authed = session.status === 'authed'
    if (to.meta.requiresAuth && !authed) {
      return { name: 'login', query: to.fullPath === '/' ? {} : { redirect: to.fullPath } }
    }
    if (to.meta.guestOnly && authed) return { name: 'modules' }
    return true
  })
  return router
}
