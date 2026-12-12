enum FormatoReporte {
  excel(
    etiqueta: 'Excel',
    ruta: '/historial/exportar-excel',
    extension: 'xlsx',
    tipoMime:
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ),
  pdf(
    etiqueta: 'PDF',
    ruta: '/historial/exportar-pdf',
    extension: 'pdf',
    tipoMime: 'application/pdf',
  );

  const FormatoReporte({
    required this.etiqueta,
    required this.ruta,
    required this.extension,
    required this.tipoMime,
  });

  final String etiqueta;
  final String ruta;
  final String extension;
  final String tipoMime;
}
