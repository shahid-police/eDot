using Microsoft.Extensions.Caching.Memory;

namespace Elegance.Infrastructure.Auth;

// Caches each admin's effective permission-module set so the per-request authorization check
// (Elegance.Api/Auth/PermissionModuleAuthorizationHandler.cs) does not hit the database on every
// call. Keys embed a global version counter rather than being invalidated individually, because
// editing one role's permissions can affect every admin holding that role at once - bumping the
// version orphans every previously cached entry in one O(1) step. RoleService/AdminUserService
// (Infrastructure) call InvalidateAll() after any write; the handler (Api) only reads. Lives here
// rather than in Elegance.Api so both sides of that dependency (Api -> Infrastructure) can use it.
// A 10-minute absolute expiry is a backstop so memory does not grow unbounded even if
// InvalidateAll is never called for some reason.
public sealed class AdminPermissionCache(IMemoryCache cache)
{
    private static int _version;

    public void InvalidateAll() => Interlocked.Increment(ref _version);

    public async Task<IReadOnlySet<string>> GetModulesAsync(long adminUserId, Func<Task<IReadOnlySet<string>>> factory)
    {
        var key = $"admin-permission-modules:{Volatile.Read(ref _version)}:{adminUserId}";
        if (cache.TryGetValue(key, out IReadOnlySet<string>? cached) && cached is not null)
        {
            return cached;
        }

        var computed = await factory();
        cache.Set(key, computed, TimeSpan.FromMinutes(10));
        return computed;
    }
}
