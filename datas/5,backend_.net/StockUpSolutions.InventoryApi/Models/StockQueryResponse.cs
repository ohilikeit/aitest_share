namespace StockUpSolutions.InventoryApi.Models
{
    public class StockQueryResponse
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public int CurrentStock { get; set; }
        public System.DateTime LastUpdated { get; set; }
    }
}