using Elegance.Application.Admin;
using Elegance.Application.Auth;
using Elegance.Application.Carts;
using Elegance.Infrastructure.Admin;
using Elegance.Infrastructure.Media;
using Elegance.Application.Checkout;
using Elegance.Application.Payments;
using Elegance.Application.Compare;
using Elegance.Application.Categories;
using Elegance.Application.Content;
using Elegance.Application.Customers;
using Elegance.Application.Inventory;
using Elegance.Application.Notifications;
using Elegance.Application.Products;
using Elegance.Infrastructure.Auth;
using Elegance.Infrastructure.Carts;
using Elegance.Infrastructure.Checkout;
using Elegance.Infrastructure.Orders;
using Elegance.Infrastructure.Payments;
using Elegance.Infrastructure.Compare;
using Elegance.Infrastructure.Catalog;
using Elegance.Infrastructure.Content;
using Elegance.Infrastructure.Customers;
using Elegance.Infrastructure.Inventory;
using Elegance.Infrastructure.Marketing;
using Elegance.Infrastructure.Notifications;
using Elegance.Infrastructure.Wishlists;
using Elegance.Application.Wishlists;
using Elegance.Infrastructure.Persistence;
using Elegance.Infrastructure.Search;
using Elegance.Application.Search;
using Elegance.Application.Vendors;
using Elegance.Infrastructure.Vendors;
using Elegance.Application.Rbac;
using Elegance.Infrastructure.Rbac;
using Elegance.Application.Wallet;
using Elegance.Infrastructure.Wallet;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;

namespace Elegance.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("DefaultConnection")
            ?? throw new InvalidOperationException(
                "Missing ConnectionStrings:DefaultConnection. Set it via appsettings, user-secrets, or the ConnectionStrings__DefaultConnection environment variable.");

        var serverVersion = new MySqlServerVersion(new Version(8, 4, 0));

        services.AddDbContext<EleganceDbContext>(options =>
            options.UseMySql(connectionString, serverVersion));

        services.AddHealthChecks()
            .AddDbContextCheck<EleganceDbContext>("database");

        services.AddScoped<IProductService, ProductService>();
        services.AddScoped<ICategoryService, CategoryService>();
        services.AddScoped<INoShopCategoryService, NoShopCategoryService>();
        services.AddScoped<INoShopVideoService, NoShopVideoService>();
        services.AddScoped<IBackInStockService, BackInStockService>();
        services.AddScoped<IRestockDetectionService, RestockDetectionService>();

        services.AddOptions<WhatsAppOptions>()
            .Bind(configuration.GetSection(WhatsAppOptions.SectionName));
        services.AddScoped<MockWhatsAppNotificationService>();
        services.AddHttpClient<WhatsAppCloudApiService>((sp, client) =>
        {
            var whatsAppOptions = sp.GetRequiredService<IOptions<WhatsAppOptions>>().Value;
            client.BaseAddress = new Uri("https://graph.facebook.com");
            client.Timeout = TimeSpan.FromSeconds(15);
        });
        // Mock is the safe default everywhere until WhatsApp:Provider is explicitly set to
        // "CloudApi" with real Meta credentials and an approved message template - resolved per
        // request (not once at startup) so a config change takes effect on the next request
        // without needing a full app restart to re-run this registration.
        services.AddScoped<IWhatsAppNotificationService>(sp =>
        {
            var whatsAppOptions = sp.GetRequiredService<IOptions<WhatsAppOptions>>().Value;
            return whatsAppOptions.Provider.Equals("CloudApi", StringComparison.OrdinalIgnoreCase)
                ? sp.GetRequiredService<WhatsAppCloudApiService>()
                : sp.GetRequiredService<MockWhatsAppNotificationService>();
        });
        services.AddScoped<IWhatsAppWebhookService, WhatsAppWebhookService>();
        services.AddHostedService<BackInStockNotificationWorker>();

        services.AddOptions<AiSearchOptions>()
            .Bind(configuration.GetSection(AiSearchOptions.SectionName));
        services.AddHttpClient<ISearchIntentService, AnthropicSearchIntentService>((sp, client) =>
        {
            var aiOptions = sp.GetRequiredService<IOptions<AiSearchOptions>>().Value;
            client.BaseAddress = new Uri(aiOptions.BaseUrl);
            client.Timeout = TimeSpan.FromSeconds(aiOptions.TimeoutSeconds + 5);
        });

        services.AddOptions<JwtOptions>()
            .Bind(configuration.GetSection(JwtOptions.SectionName))
            .Validate(options => options.Key.Length >= 32, "Jwt:Key must be set to at least 32 characters.")
            .ValidateOnStart();
        services.AddSingleton(TimeProvider.System);
        services.AddSingleton<TokenService>();
        services.AddSingleton<TotpService>();
        services.AddSingleton<TwoFactorSecretProtector>();
        services.AddMemoryCache();
        services.AddSingleton<AdminPermissionCache>();
        services.AddScoped<IRoleService, RoleService>();
        services.AddScoped<IAdminUserService, AdminUserService>();
        services.AddScoped<IAuthService, AuthService>();
        services.AddScoped<IExternalAuthService, ExternalAuthService>();
        services.AddOptions<FrontendOptions>()
            .Bind(configuration.GetSection(FrontendOptions.SectionName));
        services.AddScoped<ICustomerService, CustomerService>();
        services.AddScoped<ICartService, CartService>();
        services.AddScoped<IWishlistService, WishlistService>();
        services.AddScoped<ICompareService, CompareService>();
        services.AddOptions<CheckoutOptions>()
            .Bind(configuration.GetSection(CheckoutOptions.SectionName));
        services.AddSingleton<IPaymentGateway, CashOnDeliveryGateway>();
        services.AddSingleton<IPaymentGateway, BankTransferGateway>();
        services.AddScoped<ICheckoutService, CheckoutService>();
        services.AddScoped<OrderDetailBuilder>();

        services.AddScoped<IAuditLogService, AuditLogService>();
        services.AddScoped<IAdminAuthService, AdminAuthService>();
        services.AddScoped<IAdminTwoFactorService, AdminTwoFactorService>();
        services.AddScoped<IAdminCatalogService, AdminCatalogService>();
        services.AddScoped<IAdminProductDiscountService, AdminProductDiscountService>();
        services.AddScoped<IAdminPromoterService, AdminPromoterService>();
        services.AddScoped<IAdminPromoCodeService, AdminPromoCodeService>();
        services.AddScoped<IAdminCommissionService, AdminCommissionService>();
        services.AddScoped<IAdminPromoterPaymentService, AdminPromoterPaymentService>();
        services.AddScoped<IAdminMarketingReportService, AdminMarketingReportService>();

        services.AddOptions<CommissionOptions>()
            .Bind(configuration.GetSection(CommissionOptions.SectionName));
        services.AddHostedService<PromoterCommissionWorker>();
        services.AddScoped<IAdminNoShopService, AdminNoShopService>();
        services.AddScoped<IAdminOrderService, AdminOrderService>();
        services.AddScoped<IAdminInventoryService, AdminInventoryService>();
        services.AddScoped<IAdminBackInStockService, AdminBackInStockService>();
        services.AddScoped<IAdminCustomerService, AdminCustomerService>();
        services.AddScoped<IAdminDashboardService, AdminDashboardService>();

        services.AddOptions<StorageOptions>()
            .Bind(configuration.GetSection(StorageOptions.SectionName));
        services.AddScoped<IFileStorage>(sp =>
        {
            var storageOptions = sp.GetRequiredService<IOptions<StorageOptions>>();
            return storageOptions.Value.Provider.Equals("R2", StringComparison.OrdinalIgnoreCase)
                ? new R2FileStorage(storageOptions)
                : new LocalDiskFileStorage(sp.GetRequiredService<IHostEnvironment>(), storageOptions);
        });
        services.AddScoped<IAdminMediaService, AdminMediaService>();

        services.AddOptions<Notifications.VendorNotificationOptions>()
            .Bind(configuration.GetSection(Notifications.VendorNotificationOptions.SectionName));
        services.AddScoped<Notifications.VendorNotificationQueuer>();
        services.AddHostedService<Notifications.VendorNotificationWorker>();

        services.AddScoped<IVendorAuthService, VendorAuthService>();
        services.AddScoped<IVendorCatalogService, VendorCatalogService>();
        services.AddScoped<IVendorOrderService, VendorOrderService>();
        services.AddScoped<IAdminVendorService, AdminVendorService>();
        services.AddScoped<IAdminVendorSubmissionService, AdminVendorSubmissionService>();

        services.AddScoped<ICustomerWalletService, CustomerWalletService>();
        services.AddScoped<IAdminWalletService, AdminWalletService>();
        services.AddOptions<WalletWorkerOptions>()
            .Bind(configuration.GetSection(WalletWorkerOptions.SectionName));
        services.AddHostedService<WalletRewardWorker>();

        return services;
    }
}
