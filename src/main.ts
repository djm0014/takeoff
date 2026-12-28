import { startBuildHistory } from './lib/buildHistory';
import './styles/app.css';
import { registerSW } from 'virtual:pwa-register';
import { h } from './lib/dom';
import { installKeypad } from './lib/keypad';
import { applyTheme, loadTheme } from './lib/theme';
import { href, parseRoute } from './router';
import { renderFloorPlan } from './screens/floorPlan';
import { renderJobHome } from './screens/jobHome';
import { renderJobs } from './screens/jobs';
import { renderParts } from './screens/partsScreen';
import { renderDrawings } from './screens/drawingsScreen';
import { renderPunch } from './screens/punchScreen';
import { renderBath, renderObjects, renderPaper, renderSettings, renderTitleBlock, renderWeights } from './screens/settingsScreen';
import { renderSurvey } from './screens/surveyScreen';
import { renderTakeoff } from './screens/takeoffScreen';
import { renderWallScreen } from './screens/wallScreen';
import { topbar } from './screens/shell';

applyTheme(loadTheme());
installKeypad();

const root = document.getElementById('app')!;

async function render(): Promise<void> {
  const route = parseRoute(location.hash);
  window.scrollTo(0, 0);
  switch (route.name) {
    case 'jobs':
      await renderJobs(root);
      break;
    case 'job':
      await renderJobHome(root, route.jobId);
      break;
    case 'plan':
      await renderFloorPlan(root, route.jobId, route.view);
      break;
    case 'survey':
      await renderSurvey(root, route.jobId);
      break;
    case 'takeoff':
      await renderTakeoff(root, route.jobId);
      break;
    case 'parts':
      await renderParts(root, route.jobId);
      break;
    case 'drawings':
      await renderDrawings(root, route.jobId, route.sheet);
      break;
    case 'punch':
      await renderPunch(root, route.jobId);
      break;
    case 'settings':
      if (route.page === 'title-block') renderTitleBlock(root);
      else if (route.page === 'paper') renderPaper(root);
      else if (route.page === 'weights') renderWeights(root);
      else if (route.page === 'bath') renderBath(root);
      else if (route.page === 'objects') renderObjects(root);
      else renderSettings(root);
      break;
    case 'wall':
      await renderWallScreen(root, route.jobId, route.wallId, route.tab);
      break;
    default:
      root.replaceChildren(
        topbar('Not found', { back: href({ name: 'jobs' }) }),
        h('main', {}, h('p', { class: 'empty' }, 'That page does not exist.')),
      );
  }
}

startBuildHistory();
window.addEventListener('hashchange', () => void render());
void render();

// Works offline after the first visit; picks up new versions automatically. The iPhone app has its files already.
if (!__NATIVE__) registerSW({ immediate: true });
