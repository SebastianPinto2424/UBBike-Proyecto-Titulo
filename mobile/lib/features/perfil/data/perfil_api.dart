import 'package:ubbike/core/servicios/cliente_api.dart';

class PerfilApi {
  const PerfilApi({required this.cliente});

  final ClienteApi cliente;

  Future<void> eliminarCuenta(String contrasena) =>
      cliente.delete('/privacidad/cuenta', body: {'contrasena': contrasena});
}
