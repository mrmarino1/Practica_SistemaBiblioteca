import os
from functools import wraps
from dotenv import load_dotenv
from flask import Flask, request, jsonify, render_template
from flask_mysqldb import MySQL
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt
from werkzeug.security import check_password_hash, generate_password_hash


load_dotenv(override=True)


app = Flask(__name__)


app.config['MYSQL_HOST'] = os.environ['DB_HOST']
app.config['MYSQL_USER'] = os.environ['DB_USER']
app.config['MYSQL_PASSWORD'] = os.environ['DB_PASSWORD']
app.config['MYSQL_DB'] = os.environ['DB_NAME']
app.config['MYSQL_CURSORCLASS'] = 'DictCursor'
app.config['JWT_SECRET_KEY'] = os.environ['JWT_SECRET']


mysql = MySQL(app)
jwt = JWTManager(app)


def roles_requeridos(*roles_permitidos):
    def decorador(fn):
        @wraps(fn)
        @jwt_required()
        def wrapper(*args, **kwargs):
            claims = get_jwt()
            rol = claims.get('rol')
            if rol not in roles_permitidos:
                return jsonify({"error": "No tienes permiso para esta acción"}), 403
            return fn(*args, **kwargs)
        return wrapper
    return decorador


@app.route('/')
def vista_inicio():
    return render_template('index.html', pagina_activa='inicio')


@app.route('/libros')
def vista_libros():
    return render_template('libros.html', pagina_activa='libros')


@app.route('/prestamos')
def vista_prestamos():
    return render_template('prestamos.html', pagina_activa='prestamos')


@app.route('/usuarios')
def vista_usuarios():
    return render_template('usuarios.html', pagina_activa='usuarios')


@app.route('/api/login', methods=['POST'])
def login():
    datos = request.get_json(silent=True) or {}
    username = datos.get('username')
    password = datos.get('password')

    if not username or not password:
        return jsonify({"error": "Usuario y contraseña requeridos"}), 400

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM usuario WHERE username = %s AND activo = TRUE", (username,))
    user = cursor.fetchone()
    cursor.close()

    if not user or not check_password_hash(user['password_hash'], password):
        return jsonify({"error": "Credenciales inválidas"}), 401

    token = create_access_token(
        identity=str(user['id_usuario']),
        additional_claims={"username": user['username'], "rol": user['rol']}
    )
    return jsonify({"access_token": token, "username": user['username'], "rol": user['rol']}), 200


@app.route('/api/usuarios', methods=['POST'])
@roles_requeridos('admin')
def registrar_usuario():
    datos = request.get_json(silent=True) or {}
    username = datos.get('username')
    password = datos.get('password')
    rol = datos.get('rol', 'estudiante')

    if rol not in ('admin', 'operador', 'estudiante'):
        return jsonify({"error": "Rol inválido"}), 400

    if not username or not password:
        return jsonify({"error": "Usuario y contraseña requeridos"}), 400

    password_hash = generate_password_hash(password)

    cursor = mysql.connection.cursor()
    cursor.execute(
        "INSERT INTO usuario (username, password_hash, rol) VALUES (%s, %s, %s)",
        (username, password_hash, rol)
    )
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Usuario registrado"}), 201


@app.route('/api/libros', methods=['GET'])
def listar_libros():
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM libros")
    libros = cursor.fetchall()
    cursor.close()
    return jsonify(libros)


@app.route('/api/libros/<int:id>', methods=['GET'])
def listar_libro(id):
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM libros WHERE id = %s", (id,))
    libro = cursor.fetchone()
    cursor.close()
    if libro is None:
        return jsonify({"Error": "Libro no encontrado"}), 404
    return jsonify(libro)


@app.route('/api/libros', methods=['POST'])
@roles_requeridos('admin', 'operador')
def registrar_libro():
    datos = request.get_json(silent=True) or {}
    titulo = datos.get('titulo')
    autor = datos.get('autor')
    stock = datos.get('stock')

    cursor = mysql.connection.cursor()
    cursor.execute(
        "INSERT INTO libros (titulo, autor, stock) VALUES (%s, %s, %s)",
        (titulo, autor, stock)
    )
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Libro registrado"}), 201


@app.route('/api/libros/<int:id>', methods=['PUT'])
@roles_requeridos('admin')
def modificar_libro(id):
    datos = request.get_json(silent=True) or {}
    titulo = datos.get('titulo')
    autor = datos.get('autor')
    stock = datos.get('stock')

    cursor = mysql.connection.cursor()
    cursor.execute(
        "UPDATE libros SET titulo = %s, autor = %s, stock = %s WHERE id = %s",
        (titulo, autor, stock, id)
    )
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "libro modificado", "id": id}), 200


@app.route('/api/libros/<int:id>', methods=['DELETE'])
@roles_requeridos('admin')
def eliminar_libro(id):
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT count(*) as total FROM prestamos WHERE libro_id = %s", (id,))
    resultado = cursor.fetchone()
    if resultado['total'] > 0:
        cursor.close()
        return jsonify({"error": "No se puede eliminar el libro"}), 400

    cursor.execute("DELETE FROM libros WHERE id = %s", (id,))
    mysql.connection.commit()
    cursor.close()
    return jsonify({"mensaje": "Libro eliminado", "id": id}), 200


@app.route('/api/prestamos', methods=['GET'])
@roles_requeridos('admin', 'operador')
def listar_prestamos():
    cursor = mysql.connection.cursor()
    cursor.execute("""
        SELECT p.*, l.titulo AS libro_titulo
        FROM prestamos p
        JOIN libros l ON p.libro_id = l.id
    """)
    prestamos = cursor.fetchall()
    cursor.close()
    return jsonify(prestamos)


@app.route('/api/prestamos/<int:id>', methods=['GET'])
@roles_requeridos('admin', 'operador')
def listar_prestamo(id):
    cursor = mysql.connection.cursor()
    cursor.execute("""
        SELECT p.*, l.titulo AS libro_titulo
        FROM prestamos p
        JOIN libros l ON p.libro_id = l.id
        WHERE p.id = %s
    """, (id,))
    prestamo = cursor.fetchone()
    cursor.close()
    if prestamo is None:
        return jsonify({"Error": "Prestamo no encontrado"}), 404
    return jsonify(prestamo)


@app.route('/api/prestamos', methods=['POST'])
@roles_requeridos('admin', 'operador', 'estudiante')
def registrar_prestamo():
    datos = request.get_json(silent=True) or {}
    libro_id = datos.get('libro_id')
    estudiante = datos.get('estudiante')

    cursor = mysql.connection.cursor()
    cursor.execute("SELECT stock FROM libros WHERE id = %s", (libro_id,))
    libro = cursor.fetchone()
    if not libro or libro['stock'] <= 0:
        cursor.close()
        return jsonify({"error": "Libro sin stock disponible"}), 400

    cursor.execute(
        "INSERT INTO prestamos (libro_id, estudiante, fecha_prestamo) VALUES (%s, %s, NOW())",
        (libro_id, estudiante)
    )
    cursor.execute("UPDATE libros SET stock = stock - 1 WHERE id = %s", (libro_id,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Prestamo Registrado"}), 201


@app.route('/api/prestamos/<int:id>', methods=['PUT'])
@roles_requeridos('admin', 'operador')
def modificar_prestamo(id):
    datos = request.get_json(silent=True) or {}
    libro_id = datos.get('libro_id')
    estudiante = datos.get('estudiante')
    fecha_prestamo = datos.get('fecha_prestamo')
    estado = datos.get('estado')
    fecha_devolucion = datos.get('fecha_devolucion') or None

    cursor = mysql.connection.cursor()
    cursor.execute(
        "UPDATE prestamos SET libro_id = %s, estudiante = %s, fecha_prestamo = %s, estado = %s, fecha_devolucion = %s WHERE id = %s",
        (libro_id, estudiante, fecha_prestamo, estado, fecha_devolucion, id)
    )
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Prestamo modificado", "id": id}), 200


@app.route('/api/prestamos/<int:id>/devolver', methods=['PUT'])
@roles_requeridos('admin', 'operador')
def devolver_prestamo(id):
    cursor = mysql.connection.cursor()
    cursor.execute("SELECT * FROM prestamos WHERE id = %s", (id,))
    prestamo = cursor.fetchone()
    if not prestamo:
        cursor.close()
        return jsonify({"error": "Prestamo no encontrado"}), 404

    if prestamo['estado'] == 'devuelto':
        cursor.close()
        return jsonify({"mensaje": "El préstamo ya fue devuelto"}), 200

    cursor.execute(
        "UPDATE prestamos SET estado = 'devuelto', fecha_devolucion = NOW() WHERE id = %s",
        (id,)
    )
    cursor.execute("UPDATE libros SET stock = stock + 1 WHERE id = %s", (prestamo['libro_id'],))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Préstamo devuelto", "id": id}), 200


@app.route('/api/prestamos/<int:id>', methods=['DELETE'])
@roles_requeridos('admin')
def eliminar_prestamo(id):
    cursor = mysql.connection.cursor()
    cursor.execute("DELETE FROM prestamos WHERE id = %s", (id,))
    mysql.connection.commit()
    cursor.close()
    return jsonify({"mensaje": "Prestamo eliminado", "id": id}), 200


if __name__ == '__main__':
    app.run(debug=True)