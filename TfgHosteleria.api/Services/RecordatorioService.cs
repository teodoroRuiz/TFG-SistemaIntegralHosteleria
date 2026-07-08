using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Services
{
    public class RecordatoriosService : BackgroundService
    {
        private readonly IServiceScopeFactory _scopeFactory;
        private readonly ILogger<RecordatoriosService> _logger;

        public RecordatoriosService(
            IServiceScopeFactory scopeFactory,
            ILogger<RecordatoriosService> logger)
        {
            _scopeFactory = scopeFactory;
            _logger = logger;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            while (!stoppingToken.IsCancellationRequested)
            {
                try
                {
                    await GenerarRecordatorios();
                }
                catch (Exception ex)
                {
                    _logger.LogError(ex, "Error al generar recordatorios automáticos.");
                }

                // Espera 1 hora antes de volver a ejecutar
                await Task.Delay(TimeSpan.FromHours(1), stoppingToken);
            }
        }

        private async Task GenerarRecordatorios()
        {
            using var scope = _scopeFactory.CreateScope();
            var contexto = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var ahora = DateTime.UtcNow;
            var en24Horas = ahora.AddHours(24);

            var nuevas = new List<Notificacion>();

            // Eventos que empiezan en las próximas 24 horas
            var eventosProximos = await contexto.Eventos
                .Where(e => e.Activo
                         && e.FechaInicio >= ahora
                         && e.FechaInicio <= en24Horas)
                .ToListAsync();

            foreach (var evento in eventosProximos)
            {
                var yaExiste = await contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == evento.NegocioId &&
                    n.Tipo == "recordatorio_evento" &&
                    n.EntidadTipo == "Evento" &&
                    n.EntidadId == evento.Id &&
                    n.FechaCreacion >= ahora.AddHours(-2));

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "recordatorio_evento",
                        Mensaje = $"Recordatorio: '{evento.Titulo}' empieza el {evento.FechaInicio:dd/MM/yyyy} a las {evento.FechaInicio:HH:mm}.",
                        EntidadTipo = "Evento",
                        EntidadId = evento.Id,
                        NegocioId = evento.NegocioId
                    });
            }

            // Tareas con fecha límite en las próximas 24 horas
            var tareasProximas = await contexto.Tareas
                .Where(t => t.Activo
                         && t.Estado != EstadosTarea.Completada
                         && t.FechaLimite.HasValue
                         && t.FechaLimite >= ahora
                         && t.FechaLimite <= en24Horas)
                .ToListAsync();

            foreach (var tarea in tareasProximas)
            {
                var yaExiste = await contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == tarea.NegocioId &&
                    n.Tipo == "recordatorio_tarea" &&
                    n.EntidadTipo == "Tarea" &&
                    n.EntidadId == tarea.Id &&
                    n.FechaCreacion >= ahora.AddHours(-2));

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "recordatorio_tarea",
                        Mensaje = $"Recordatorio: la tarea '{tarea.Titulo}' vence el {tarea.FechaLimite!.Value:dd/MM/yyyy HH:mm}.",
                        EntidadTipo = "Tarea",
                        EntidadId = tarea.Id,
                        NegocioId = tarea.NegocioId
                    });
            }

            if (nuevas.Count > 0)
            {
                contexto.Notificaciones.AddRange(nuevas);
                await contexto.SaveChangesAsync();
                _logger.LogInformation("{Count} recordatorios generados.", nuevas.Count);
            }
        }
    }
}