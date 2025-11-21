class Livestock:
    def __init__(self, id, name, breed, age, weight, price, description):
        self.id = id
        self.name = name
        self.breed = breed
        self.age = age
        self.weight = weight
        self.price = price
        self.description = description

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "breed": self.breed,
            "age": self.age,
            "weight": self.weight,
            "price": self.price,
            "description": self.description
        }