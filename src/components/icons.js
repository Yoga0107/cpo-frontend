import add from '@material-symbols/svg-400/outlined/add.svg?raw'
import apps from '@material-symbols/svg-400/outlined/apps.svg?raw'
import arrow_back from '@material-symbols/svg-400/outlined/arrow_back.svg?raw'
import arrow_forward from '@material-symbols/svg-400/outlined/arrow_forward.svg?raw'
import block from '@material-symbols/svg-400/outlined/block.svg?raw'
import bolt from '@material-symbols/svg-400/outlined/bolt.svg?raw'
import check_circle from '@material-symbols/svg-400/outlined/check_circle.svg?raw'
import close from '@material-symbols/svg-400/outlined/close.svg?raw'
import corporate_fare from '@material-symbols/svg-400/outlined/corporate_fare.svg?raw'
import edit from '@material-symbols/svg-400/outlined/edit.svg?raw'
import engineering from '@material-symbols/svg-400/outlined/engineering.svg?raw'
import error from '@material-symbols/svg-400/outlined/error.svg?raw'
import expand_more from '@material-symbols/svg-400/outlined/keyboard_arrow_down.svg?raw'
import factory from '@material-symbols/svg-400/outlined/factory.svg?raw'
import group from '@material-symbols/svg-400/outlined/group.svg?raw'
import inventory_2 from '@material-symbols/svg-400/outlined/inventory_2.svg?raw'
import language from '@material-symbols/svg-400/outlined/language.svg?raw'
import location_on from '@material-symbols/svg-400/outlined/location_on.svg?raw'
import logout from '@material-symbols/svg-400/outlined/logout.svg?raw'
import mail from '@material-symbols/svg-400/outlined/mail.svg?raw'
import progress_activity from '@material-symbols/svg-400/outlined/progress_activity.svg?raw'
import refresh from '@material-symbols/svg-400/outlined/refresh.svg?raw'
import search from '@material-symbols/svg-400/outlined/search.svg?raw'
import speed from '@material-symbols/svg-400/outlined/speed.svg?raw'
import trending_up from '@material-symbols/svg-400/outlined/trending_up.svg?raw'
import verified from '@material-symbols/svg-400/outlined/verified.svg?raw'
import visibility from '@material-symbols/svg-400/outlined/visibility.svg?raw'
import visibility_off from '@material-symbols/svg-400/outlined/visibility_off.svg?raw'

export const icons = {
  add, apps, block, close, edit, group, search, arrow_back, arrow_forward, bolt, check_circle, corporate_fare, engineering, error,
  expand_more, factory, inventory_2, language, location_on, logout, mail, progress_activity,
  refresh, speed, trending_up, verified, visibility, visibility_off,
}

export const moduleIcons = {
  oee: 'speed',
  productivity: 'trending_up',
  ipmans: 'engineering',
  plant_management: 'factory',
  qms: 'verified',
  quality: 'verified',
  energy: 'bolt',
  inventory: 'inventory_2',
}

export function moduleIcon(key) {
  return moduleIcons[key] || 'apps'
}
