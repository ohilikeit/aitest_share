using System.ComponentModel.DataAnnotations;

namespace StockUpSolutions.InventoryApi.Models
{
    public class StockUpdateRequest
    {
        [Required]
        public int ProductId { get; set; }

        [Required]
        [Range(1, int.MaxValue, ErrorMessage = "Quantity must be at least 1")]
        public int QuantityToDeduct { get; set; }
    }
}