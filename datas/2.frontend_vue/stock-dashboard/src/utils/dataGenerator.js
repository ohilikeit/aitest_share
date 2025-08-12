
export function startGeneratingStockData(callback) {
  let currentPrice = 100;
  let time = 0;

  const intervalId = setInterval(() => {
    time++;
    // Simulate price fluctuation
    currentPrice += (Math.random() - 0.5) * 2;
    if (currentPrice < 0) currentPrice = 0;

    const newData = {
      labels: Array.from({ length: time }, (_, i) => `Time ${i + 1}`),
      datasets: [
        {
          label: 'Stock Price',
          backgroundColor: 'rgba(75, 192, 192, 0.2)',
          borderColor: 'rgba(75, 192, 192, 1)',
          borderWidth: 1,
          data: Array.from({ length: time }, (_, i) => {
            // This is a simplified approach. In a real scenario, you'd store historical data.
            // For now, we'll just use the current price for the last data point.
            if (i === time - 1) return currentPrice;
            return currentPrice + (Math.random() - 0.5) * 10; // Simulate some historical variance
          }),
        },
      ],
    };
    callback(newData);
  }, 1000); // Generate data every 1 second

  return intervalId; // Return the interval ID to allow clearing it later
}

export function stopGeneratingStockData(intervalId) {
  clearInterval(intervalId);
}
