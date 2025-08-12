using System.Web;
using System.Web.Http;
using SimpleInjector;
using SimpleInjector.Integration.WebApi;
using StockUpSolutions.InventoryApi.Controllers;
using StockUpSolutions.InventoryApi.Data;
using StockUpSolutions.InventoryApi.Services;

namespace StockUpSolutions.InventoryApi
{
    public class WebApiApplication : HttpApplication
    {
        protected void Application_Start()
        {
            GlobalConfiguration.Configure(WebApiConfig.Register);

            var container = new Container();
            container.Options.DefaultScopedLifestyle = new WebApiRequestLifestyle();

            // Register your types, for instance:
            container.Register<StockUpDbContext>(Lifestyle.Singleton);
            container.Register<IInventoryRepository, InventoryRepository>(Lifestyle.Scoped);
            container.Register<InventoryService>(Lifestyle.Scoped);
            container.Register<InventoryController>(Lifestyle.Scoped); // Register controllers for Web API

            container.Verify();

            GlobalConfiguration.Configuration.DependencyResolver =
                new SimpleInjectorWebApiDependencyResolver(container);
        }
    }
}