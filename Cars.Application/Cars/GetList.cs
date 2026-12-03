using Cars.Application.Cars.DTOs;
using Cars.Application.Common;
using Cars.Infrastructure;
using MediatR;
using Microsoft.EntityFrameworkCore;
namespace Cars.Application.Cars;

public class GetList
{
    public class Query : IRequest<PagedResult<CarDto>>
    {
        public CarQueryParams Params { get; set; } = new();
    }
    public class Handler : IRequestHandler<Query, PagedResult<CarDto>>
    {
        private readonly DataContext _context;
        public Handler(DataContext context)
        {
            _context = context;
        }
        public async Task<PagedResult<CarDto>> Handle(Query request, CancellationToken
        cancellationToken)
        {
            var parameters = request.Params;
            var pageNumber = parameters.PageNumber < 1 ? 1 : parameters.PageNumber;
            var pageSize = parameters.PageSize < 1 ? 10 : parameters.PageSize;
            var query = _context.Cars.AsNoTracking().AsQueryable();

            // Filtrowanie po marce/modelu.
            if (!string.IsNullOrWhiteSpace(parameters.Search))
            {
                var search = parameters.Search.Trim().ToLower();
                query = query.Where(car => car.Brand.ToLower().Contains(search)
                || car.Model.ToLower().Contains(search));
            }

            // Paliwo.
            if (parameters.FuelType.HasValue)
            {
                query = query.Where(car => (int)car.FuelType ==
                parameters.FuelType.Value);
            }

            // Nadwozie.
            if (parameters.BodyType.HasValue)
            {
                query = query.Where(car => (int)car.BodyType ==
                parameters.BodyType.Value);
            }

            // Wyposażenie -- wariant AND.
            foreach (var featureId in request.Params.FeatureIds)
            {
                query = query.Where(car => car.Features.Any(feature =>
                feature.Id == featureId));
            }
            // Liczba wszystkich wyników po filtrach.
            var totalCount = await query.CountAsync(cancellationToken);

            // Sortowanie.
            var descending = parameters.SortDirection.Equals("desc",
            StringComparison.OrdinalIgnoreCase);
            query = parameters.SortBy.ToLowerInvariant() switch
            {
                "model" => descending
                ? query.OrderByDescending(c => c.Model)
                : query.OrderBy(c => c.Model),

                "productiondate" => descending
                ? query.OrderByDescending(c => c.ProductionDate)
                : query.OrderBy(c => c.ProductionDate),

                "averagefuelconsumption" => descending
                ? query.OrderByDescending(c => c.AverageFuelConsumption)
                : query.OrderBy(c => c.AverageFuelConsumption),

                // Przypadek domyślny.
                _ => descending
                ? query.OrderByDescending(c => c.Brand)
                : query.OrderBy(c => c.Brand),
            };

            // Stronicowanie.
            var skip = (pageNumber - 1) * pageSize;
            var items = await query
            .Skip(skip)
            .Take(pageSize)
            .Select(car => new CarDto
            {
                Id = car.Id,
                Brand = car.Brand,
                Model = car.Model,
                DoorsNumber = car.DoorsNumber,
                LuggageCapacity = car.LuggageCapacity,
                EngineCapacity = car.EngineCapacity,
                FuelType = car.FuelType,
                ProductionDate = car.ProductionDate,
                AverageFuelConsumption = car.AverageFuelConsumption,
                BodyType = car.BodyType,
                Photos = car.Photos.Select(photo => new CarPhotoDto(
                    photo.Id,
                    photo.Url,
                    photo.IsMain)).ToList(),
                Features = car.Features
                    .Select(feature => new FeatureDto(feature.Id, feature.Name)).ToList()
            }).ToListAsync(cancellationToken);

            return new PagedResult<CarDto>
            {
                Items = items,
                PageNumber = pageNumber,
                PageSize = pageSize,
                TotalCount = totalCount,
            };
        }
    }
}