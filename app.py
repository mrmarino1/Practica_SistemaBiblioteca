import os
from dotenv import load_dotenv
from flask import Flask,request,jsonify,render_template
from flask_mysqldb import MySQL
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt
from werkzeug.security import check_password_hash


load_dotenv(override=True)


app = Flask(__name__)


app.config['MYSQL_HOST'] = os.environ['DB_HOST']
app.config['MYSQL_USER']= os.environ['DB_USER']
app.config['MYSQL_PASSWORD'] = os.environ['DB_PASSWORD']
app.config['MYSQL_DB'] = os.environ['DB_NAME']
app.config['MYSQL_CURSORCLASS'] = 'DictCursor'
app.config['JWT_SECRET_KEY'] = os.environ['JWT_SECRET']


mysql = MySQL(app)
jwt = JWTManager(app)


@app.route('/')
def inicio():
    return jsonify({"mensaje": "API Biblioteca funcionando"})


# region TODO para LIBROS

# GET /api/libros           para listar los libros
@app.route('/api/libros', methods = ['GET'])
def listar_libros():
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM libros"
    cursor.execute(sql)
    libros = cursor.fetchall()
    cursor.close()
    return jsonify(libros)


# GET /api/libros/<id>      para listar un libro con id
@app.route('/api/libros/<int:id>', methods = ['GET'])
def listar_libro(id):
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM libros WHERE id = %s"
    cursor.execute(sql, (id,))
    libro = cursor.fetchone()
    cursor.close()
    if libro is None:
        return jsonify({"Error": "Libro no encontrado"}), 404
    return jsonify(libro)


# POST /api/libros          para registrar un libro
@app.route('/api/libros', methods=['POST'])
def registrar_libro():  

    datos = request.get_json(silent=True)

    titulo = datos.get('titulo')
    autor = datos.get('autor')
    stock = datos.get('stock')
    
    cursor = mysql.connection.cursor()
    sql = "INSERT INTO libros (titulo, autor, stock) VALUES (%s, %s, %s)"
    cursor.execute(sql, (titulo, autor, stock,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Libro registrado"}),201


# PUT /api/libros/<id>      para modificar un libro con id
@app.route('/api/libros/<int:id>', methods = ['PUT'])
def modificar_libro(id):
    datos = request.get_json(silent=True)

    titulo = datos.get('titulo')
    autor = datos.get('autor')
    stock = datos.get('stock')

    cursor = mysql.connection.cursor()
    sql = "UPDATE libros SET titulo = %s, autor = %s, stock = %s WHERE id = %s"
    cursor.execute(sql, (titulo, autor, stock, id))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "libro modificado", "id": id}),200


# DELETE /api/libros/id     para eliminar un libro con id
@app.route('/api/libros/<int:id>', methods = ['DELETE'])
def eliminar_libro(id):
    #verificar si el libro tiene prestamos
    sql = "SELECT count(*) as total FROM prestamos WHERE libro_id = %s"
    cursor = mysql.connection.cursor()
    cursor.execute(sql, (id,))

    resultado = cursor.fetchone()
    if resultado['total'] > 0:
        return jsonify({"error": "no se puede eliminar el libro"}),400

    sql = "DELETE FROM libros WHERE id = %s"
    cursor.execute(sql, (id,))
    mysql.connection.commit()
    cursor.close()
    return jsonify({"mensaje": "Libro eliminado", "id":id}),200


# endregion

# region TODO para prestamos

# GET /api/prestamos        para listar los prestamos
@app.route('/api/prestamos', methods = ['GET'])
def listar_prestamos():
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM prestamos"
    cursor.execute(sql)
    prestamos = cursor.fetchall()
    cursor.close()
    return jsonify(prestamos)

# GET /api/prestamos/<id>   para listar un prestamo con id
@app.route('/api/prestamos/<int:id>', methods = ['GET'])
def listar_prestamo(id):
    cursor = mysql.connection.cursor()
    sql = "SELECT * FROM prestamos WHERE id = %s"
    cursor.execute(sql, (id,))
    prestamo = cursor.fetchone()
    cursor.close()
    if prestamo is None:
        return jsonify({"Error": "Prestamo no encontrado"}),404
    return jsonify(prestamo)


# POST /api/prestamos       para registrar un prestamo
@app.route('/api/prestamos', methods=['POST'])
def registrar_prestamo():

    datos = request.get_json(silent=True)

    libro_id = datos.get('libro_id')
    estudiante = datos.get('estudiante')

    cursor = mysql.connection.cursor()
    sql = "INSERT INTO prestamos (libro_id, estudiante, fecha_prestamo) VALUES (%s, %s, NOW())"
    cursor.execute(sql, (libro_id, estudiante,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Prestamo Registrado"}),201


# PUT /api/prestamos/<id>    para modificar un libro con id
@app.route('/api/prestamos/<int:id>', methods = ['PUT'])
def modificar_prestamo(id):

    datos = request.get_json(silent=True)

    libro_id = datos.get('libro_id')
    estudiante = datos.get('estudiante')
    fecha_prestamo = datos.get('fecha_prestamo')
    estado = datos.get('estado')
    fecha_devolucion = datos.get('fecha_devolucion')

    cursor = mysql.connection.cursor()
    sql = "UPDATE prestamos SET libro_id = %s, estudiante = %s, fecha_prestamo = %s, estado = %s, fecha_devolucion = %s WHERE id = %s"
    cursor.execute(sql, (libro_id, estudiante, fecha_prestamo, estado, fecha_devolucion, id,))
    mysql.connection.commit()
    cursor.close()

    return jsonify({"mensaje": "Prestamo modificado", "id":id}),200


# DELETE /api/prestamos/id  para eliminar un prestamo con id
@app.route('/api/prestamos/<int:id>', methods = ['DELETE'])
def eliminar_prestamo(id):

    cursor = mysql.connection.cursor()

    sql = "DELETE FROM prestamos WHERE id = %s"
    cursor.execute(sql, (id,))
    mysql.connection.commit()
    cursor.close()
    return jsonify({"mensaje": "Prestamo eliminado", "id": id}),200

# endregion

if __name__ == '__main__':
    app.run(debug=True)