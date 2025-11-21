# This file makes routes a package
from flask import Blueprint

main_bp = Blueprint('main', __name__)

from . import socket_routes