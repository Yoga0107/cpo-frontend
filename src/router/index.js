import { createRouter, createWebHistory } from 'vue-router'
import { can, ensureSession, session } from '../stores/session'
import LoginView from '../views/LoginView.vue'
import ModuleReviewView from '../views/ModuleReviewView.vue'
import PlantManagementView from '../views/PlantManagementView.vue'

export function createAppRouter(history = createWebHistory()) {
  const router = createRouter({
    history,
    routes: [
      { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
      { path: '/', name: 'modules', component: ModuleReviewView, meta: { requiresAuth: true } },
      {
        path: '/plants',
        name: 'plants',
        component: PlantManagementView,
        meta: { requiresAuth: true, permission: 'plant_management.access' },
      },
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
    if (to.meta.permission && !can(to.meta.permission)) return { name: 'modules' }
    return true
  })
  return router
}
