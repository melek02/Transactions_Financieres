# core/cassandra_config.py
from cassandra.policies import WhiteListRoundRobinPolicy

CASSANDRA_LOAD_BALANCING_POLICY = WhiteListRoundRobinPolicy(['127.0.0.1'])