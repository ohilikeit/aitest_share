using StockUpSolutions.InventoryApi.Models;
using StockUpSolutions.InventoryApi.Services;
using System.Web.Http;

namespace StockUpSolutions.InventoryApi.Controllers
{
    [RoutePrefix("api/inventory")]
    public class InventoryController : ApiController
    {
        private readonly InventoryService _inventoryService;

        public InventoryController(InventoryService inventoryService)
        {
            _inventoryService = inventoryService;
        }

        [HttpGet]
        [Route("{productId:int}")]
        public IHttpActionResult GetStockDetails(int productId)
        {
            var stock = _inventoryService.GetStockDetails(productId);
            if (stock == null)
            {
                return NotFound();
            }
            return Ok(stock);
        }

        [HttpPost]
        [Route("deduct")]
        public IHttpActionResult DeductStock([FromBody] StockUpdateRequest request)
        {
            if (!ModelState.IsValid)
            {
                return BadRequest(ModelState);
            }

            if (_inventoryService.DeductStock(request))
            {
                return Ok("Stock deducted successfully.");
            }
            return BadRequest("Failed to deduct stock. Insufficient quantity or product not found.");
        }
    }
}