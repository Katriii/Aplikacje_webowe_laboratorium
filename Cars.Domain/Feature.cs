namespace Cars.Domain;

public class Feature
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;

    // atrybut nawigacyjny EF
    public ICollection<Car> Cars { get; set; } = new List<Car>();
}
