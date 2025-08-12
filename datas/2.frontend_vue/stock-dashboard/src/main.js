import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import Chart from 'chart.js/auto';
import './assets/styles.css';

const app = createApp(App)
app.use(router)
app.mount('#app')

// Chart.js 전역 설정 (필요시)
// Chart.defaults.borderColor = '#444';
// Chart.defaults.color = '#eee';
