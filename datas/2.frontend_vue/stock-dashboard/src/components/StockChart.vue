<template>
  <div class="stock-chart-container">
    <canvas ref="stockChartCanvas"></canvas>
  </div>
</template>

<script>
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

export default {
  name: 'StockChart',
  props: {
    stockData: {
      type: Array,
      required: true,
    },
  },
  data() {
    return {
      chartInstance: null,
    };
  },
  watch: {
    stockData: {
      handler(newData) {
        this.updateChart(newData);
      },
      deep: true,
    },
  },
  mounted() {
    this.renderChart();
  },
  beforeUnmount() {
    if (this.chartInstance) {
      this.chartInstance.destroy();
    }
  },
  methods: {
    renderChart() {
      const ctx = this.$refs.stockChartCanvas.getContext('2d');
      this.chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
          labels: this.stockData.map((d) => d.time),
          datasets: [
            {
              label: 'Stock Price',
              data: this.stockData.map((d) => d.price),
              borderColor: 'rgb(75, 192, 192)',
              tension: 0.1,
              fill: false,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false, // 애니메이션 비활성화
          scales: {
            x: {
              type: 'category',
              title: {
                display: true,
                text: 'Time',
              },
            },
            y: {
              title: {
                display: true,
                text: 'Price',
              },
            },
          },
          plugins: {
            legend: {
              display: true,
            },
            tooltip: {
              enabled: true,
            },
          },
        },
      });
    },
    updateChart(newData) {
      if (this.chartInstance) {
        this.chartInstance.data.labels = newData.map((d) => d.time);
        this.chartInstance.data.datasets[0].data = newData.map((d) => d.price);
        this.chartInstance.update();
      }
    },
  },
};
</script>

<style scoped>
.stock-chart-container {
  position: relative;
  height: 400px; /* 차트 높이 고정 */
  width: 100%;
}
</style>
