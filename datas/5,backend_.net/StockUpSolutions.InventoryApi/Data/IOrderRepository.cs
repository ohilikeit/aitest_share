using StockUpSolutions.InventoryApi.Models;

namespace StockUpSolutions.InventoryApi.Data
{
    public interface IOrderRepository
    {
        void AddOrder(Order order);
        void SaveChanges();
    }
}