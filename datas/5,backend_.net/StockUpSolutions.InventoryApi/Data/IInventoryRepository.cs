using StockUpSolutions.InventoryApi.Models;
using System.Threading.Tasks;

namespace StockUpSolutions.InventoryApi.Data
{
    public interface IInventoryRepository
    {
        Inventory GetStockByProductId(int productId);
        void UpdateStock(Inventory inventory);
        void SaveChanges();
    }
}